"""
PyTorch 模型解析器
使用 AST 解析 PyTorch nn.Module 定义
"""

import ast
import re
from typing import List, Dict, Any, Optional, Tuple
from .base_parser import BaseParser, ModelInfo, LayerInfo, ConnectionInfo, TrainingInfo


class PyTorchLayerVisitor(ast.NodeVisitor):
    """AST 访问器，用于提取 PyTorch 层定义"""
    
    # PyTorch 层类型映射
    LAYER_MAPPING = {
        # 卷积层
        'Conv1d': 'Conv1d',
        'Conv2d': 'Conv2d', 
        'Conv3d': 'Conv3d',
        'ConvTranspose2d': 'ConvTranspose2d',
        # 池化层
        'MaxPool1d': 'MaxPool1d',
        'MaxPool2d': 'MaxPool2d',
        'AvgPool2d': 'AvgPool2d',
        'AdaptiveAvgPool2d': 'AdaptiveAvgPool2d',
        'AdaptiveMaxPool2d': 'AdaptiveMaxPool2d',
        # 全连接
        'Linear': 'Linear',
        # 归一化
        'BatchNorm1d': 'BatchNorm1d',
        'BatchNorm2d': 'BatchNorm2d',
        'LayerNorm': 'LayerNorm',
        'GroupNorm': 'GroupNorm',
        # 激活函数
        'ReLU': 'ReLU',
        'LeakyReLU': 'LeakyReLU',
        'Sigmoid': 'Sigmoid',
        'Tanh': 'Tanh',
        'Softmax': 'Softmax',
        'GELU': 'GELU',
        'SiLU': 'SiLU',
        # Dropout
        'Dropout': 'Dropout',
        'Dropout2d': 'Dropout2d',
        # 容器
        'Sequential': 'Sequential',
        'ModuleList': 'ModuleList',
        'ModuleDict': 'ModuleDict',
        # Transformer
        'MultiheadAttention': 'MultiheadAttention',
        'Transformer': 'Transformer',
        'TransformerEncoder': 'TransformerEncoder',
        'TransformerDecoder': 'TransformerDecoder',
        'TransformerEncoderLayer': 'TransformerEncoderLayer',
        'TransformerDecoderLayer': 'TransformerDecoderLayer',
        # RNN
        'LSTM': 'LSTM',
        'GRU': 'GRU',
        'RNN': 'RNN',
        # 嵌入
        'Embedding': 'Embedding',
        # 其他
        'Flatten': 'Flatten',
    }
    
    # 参数名称标准化
    PARAM_NAMES = {
        'Conv2d': ['in_channels', 'out_channels', 'kernel_size', 'stride', 'padding', 'dilation', 'groups', 'bias'],
        'Linear': ['in_features', 'out_features', 'bias'],
        'BatchNorm2d': ['num_features', 'eps', 'momentum', 'affine', 'track_running_stats'],
        'MaxPool2d': ['kernel_size', 'stride', 'padding', 'dilation', 'return_indices', 'ceil_mode'],
        'Dropout': ['p', 'inplace'],
        'LSTM': ['input_size', 'hidden_size', 'num_layers', 'bias', 'batch_first', 'dropout', 'bidirectional'],
        'Embedding': ['num_embeddings', 'embedding_dim', 'padding_idx', 'max_norm'],
        'MultiheadAttention': ['embed_dim', 'num_heads', 'dropout', 'bias', 'batch_first'],
    }
    
    def __init__(self):
        self.layers: List[LayerInfo] = []
        self.model_name: str = ""
        self.current_class: Optional[str] = None
        self.in_init: bool = False
        self.layer_order: List[str] = []  # 从 forward 方法提取的层顺序
    
    def visit_ClassDef(self, node: ast.ClassDef) -> None:
        """访问类定义"""
        if self._is_nn_module(node):
            self.model_name = node.name
            self.current_class = node.name
            self.layers = []
            self.layer_order = []
            
            # 先解析 forward 获取层顺序
            self._parse_forward(node)
            # 再解析 __init__ 获取层定义
            self._parse_init(node)
            
        self.generic_visit(node)
    
    def _is_nn_module(self, node: ast.ClassDef) -> bool:
        """检查类是否继承自 nn.Module"""
        for base in node.bases:
            base_str = self._get_full_name(base)
            if 'Module' in base_str or 'nn.Module' in base_str:
                return True
        return False
    
    def _get_full_name(self, node: ast.AST) -> str:
        """获取节点的完整名称"""
        if isinstance(node, ast.Name):
            return node.id
        elif isinstance(node, ast.Attribute):
            return f"{self._get_full_name(node.value)}.{node.attr}"
        elif isinstance(node, ast.Call):
            return self._get_full_name(node.func)
        return ""
    
    def _parse_init(self, class_node: ast.ClassDef) -> None:
        """解析 __init__ 方法提取层定义"""
        for item in class_node.body:
            if isinstance(item, ast.FunctionDef) and item.name == "__init__":
                self.in_init = True
                for stmt in item.body:
                    self._extract_layer_from_stmt(stmt)
                self.in_init = False
    
    def _parse_forward(self, class_node: ast.ClassDef) -> None:
        """解析 forward 方法提取层调用顺序"""
        for item in class_node.body:
            if isinstance(item, ast.FunctionDef) and item.name == "forward":
                for stmt in ast.walk(item):
                    if isinstance(stmt, ast.Call):
                        func_name = self._get_full_name(stmt.func)
                        # 提取 self.xxx(...) 调用
                        if func_name.startswith("self."):
                            layer_name = func_name[5:]  # 去掉 "self."
                            if layer_name and layer_name not in self.layer_order:
                                self.layer_order.append(layer_name)
    
    def _extract_layer_from_stmt(self, stmt: ast.AST) -> None:
        """从语句中提取层定义"""
        if isinstance(stmt, ast.Assign):
            for target in stmt.targets:
                if isinstance(target, ast.Attribute) and isinstance(target.value, ast.Name):
                    if target.value.id == "self":
                        layer_name = target.attr
                        layer_info = self._parse_layer_call(layer_name, stmt.value)
                        if layer_info:
                            self.layers.append(layer_info)
        
        elif isinstance(stmt, ast.AnnAssign):
            if isinstance(stmt.target, ast.Attribute) and isinstance(stmt.target.value, ast.Name):
                if stmt.target.value.id == "self" and stmt.value:
                    layer_name = stmt.target.attr
                    layer_info = self._parse_layer_call(layer_name, stmt.value)
                    if layer_info:
                        self.layers.append(layer_info)
    
    def _parse_layer_call(self, name: str, node: ast.AST) -> Optional[LayerInfo]:
        """解析层调用表达式"""
        if isinstance(node, ast.Call):
            func_name = self._get_full_name(node.func)
            layer_type = self._extract_layer_type(func_name)
            
            if layer_type:
                params = self._extract_params(node, layer_type)
                
                # 处理 Sequential
                if layer_type == "Sequential":
                    children = self._parse_sequential(node)
                    return LayerInfo(
                        name=name,
                        layer_type=layer_type,
                        params=params,
                        children=children
                    )
                
                return LayerInfo(
                    name=name,
                    layer_type=layer_type,
                    params=params
                )
        
        return None
    
    def _extract_layer_type(self, func_name: str) -> Optional[str]:
        """从函数名提取层类型"""
        # 处理 nn.Conv2d, torch.nn.Linear 等
        parts = func_name.split(".")
        for part in reversed(parts):
            if part in self.LAYER_MAPPING:
                return self.LAYER_MAPPING[part]
        return None
    
    def _extract_params(self, call_node: ast.Call, layer_type: str) -> Dict[str, Any]:
        """提取层参数"""
        params = {}
        param_names = self.PARAM_NAMES.get(layer_type, [])
        
        # 位置参数
        for i, arg in enumerate(call_node.args):
            if i < len(param_names):
                params[param_names[i]] = self._get_value(arg)
            else:
                params[f"arg_{i}"] = self._get_value(arg)
        
        # 关键字参数
        for keyword in call_node.keywords:
            if keyword.arg:
                params[keyword.arg] = self._get_value(keyword.value)
        
        return params
    
    def _get_value(self, node: ast.AST) -> Any:
        """从 AST 节点获取值"""
        if isinstance(node, ast.Constant):
            return node.value
        elif isinstance(node, ast.Num):  # Python 3.7 兼容
            return node.n
        elif isinstance(node, ast.Str):  # Python 3.7 兼容
            return node.s
        elif isinstance(node, ast.Name):
            if node.id == "True":
                return True
            elif node.id == "False":
                return False
            elif node.id == "None":
                return None
            return node.id
        elif isinstance(node, ast.Tuple):
            return tuple(self._get_value(elt) for elt in node.elts)
        elif isinstance(node, ast.List):
            return [self._get_value(elt) for elt in node.elts]
        elif isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -self._get_value(node.operand)
        elif isinstance(node, ast.BinOp):
            # 简单处理二元运算
            left = self._get_value(node.left)
            right = self._get_value(node.right)
            if isinstance(node.op, ast.Mult) and isinstance(left, (int, float)) and isinstance(right, (int, float)):
                return left * right
            elif isinstance(node.op, ast.Add) and isinstance(left, (int, float)) and isinstance(right, (int, float)):
                return left + right
        return str(ast.dump(node))
    
    def _parse_sequential(self, call_node: ast.Call) -> List[LayerInfo]:
        """解析 nn.Sequential 中的层"""
        children = []
        for i, arg in enumerate(call_node.args):
            if isinstance(arg, ast.Call):
                func_name = self._get_full_name(arg.func)
                layer_type = self._extract_layer_type(func_name)
                if layer_type:
                    params = self._extract_params(arg, layer_type)
                    children.append(LayerInfo(
                        name=f"layer_{i}",
                        layer_type=layer_type,
                        params=params
                    ))
        return children


class TrainingVisitor(ast.NodeVisitor):
    """AST 访问器，用于提取训练配置"""
    
    OPTIMIZERS = ['Adam', 'SGD', 'AdamW', 'RMSprop', 'Adagrad', 'Adadelta']
    LOSS_FUNCTIONS = ['CrossEntropyLoss', 'MSELoss', 'BCELoss', 'BCEWithLogitsLoss', 
                      'NLLLoss', 'L1Loss', 'SmoothL1Loss']
    
    def __init__(self):
        self.training_info = TrainingInfo()
    
    def visit_Call(self, node: ast.Call) -> None:
        """访问函数调用"""
        func_name = self._get_full_name(node.func)
        
        # 检测优化器
        for opt in self.OPTIMIZERS:
            if opt in func_name:
                self.training_info.optimizer = opt
                self._extract_optimizer_params(node)
                break
        
        # 检测损失函数
        for loss in self.LOSS_FUNCTIONS:
            if loss in func_name:
                self.training_info.loss_function = loss
                break
        
        self.generic_visit(node)
    
    def visit_For(self, node: ast.For) -> None:
        """访问 for 循环，检测训练循环"""
        # 检测 for epoch in range(...)
        if isinstance(node.target, ast.Name) and node.target.id in ['epoch', 'e', 'ep']:
            if isinstance(node.iter, ast.Call):
                func = node.iter.func
                if isinstance(func, ast.Name) and func.id == 'range':
                    if node.iter.args:
                        epochs = self._get_value(node.iter.args[-1])
                        if isinstance(epochs, int):
                            self.training_info.epochs = epochs
        
        self.generic_visit(node)
    
    def _get_full_name(self, node: ast.AST) -> str:
        """获取节点的完整名称"""
        if isinstance(node, ast.Name):
            return node.id
        elif isinstance(node, ast.Attribute):
            return f"{self._get_full_name(node.value)}.{node.attr}"
        return ""
    
    def _get_value(self, node: ast.AST) -> Any:
        """从 AST 节点获取值"""
        if isinstance(node, ast.Constant):
            return node.value
        elif isinstance(node, ast.Num):
            return node.n
        elif isinstance(node, ast.Name):
            return node.id
        return None
    
    def _extract_optimizer_params(self, node: ast.Call) -> None:
        """提取优化器参数"""
        for keyword in node.keywords:
            if keyword.arg == 'lr':
                lr = self._get_value(keyword.value)
                if isinstance(lr, (int, float)):
                    self.training_info.learning_rate = float(lr)
            self.training_info.optimizer_params[keyword.arg] = self._get_value(keyword.value)


class PyTorchParser(BaseParser):
    """PyTorch 模型解析器"""
    
    def detect_framework(self, code: str) -> bool:
        """检测是否为 PyTorch 代码"""
        pytorch_patterns = [
            r'import\s+torch',
            r'from\s+torch',
            r'nn\.Module',
            r'torch\.nn',
        ]
        for pattern in pytorch_patterns:
            if re.search(pattern, code):
                return True
        return False
    
    def parse(self, code: str) -> List[ModelInfo]:
        """解析 PyTorch 代码"""
        try:
            tree = ast.parse(code)
        except SyntaxError as e:
            self.errors.append(f"Syntax error: {e}")
            return []
        
        models = []
        
        # 提取模型结构
        layer_visitor = PyTorchLayerVisitor()
        layer_visitor.visit(tree)
        
        if layer_visitor.layers:
            # 提取训练配置
            training_visitor = TrainingVisitor()
            training_visitor.visit(tree)
            
            # 生成连接信息
            connections = self._generate_connections(layer_visitor.layers, layer_visitor.layer_order)
            
            # 计算参数数量
            total_params = 0
            for layer in layer_visitor.layers:
                layer.num_params = self.calculate_params(layer)
                total_params += layer.num_params
                # 递归处理子层
                for child in layer.children:
                    child.num_params = self.calculate_params(child)
                    total_params += child.num_params
            
            model_info = ModelInfo(
                name=layer_visitor.model_name,
                framework="pytorch",
                layers=layer_visitor.layers,
                connections=connections,
                training_info=training_visitor.training_info,
                total_params=total_params,
                trainable_params=total_params  # 简化处理
            )
            models.append(model_info)
        
        return models
    
    def _generate_connections(self, layers: List[LayerInfo], layer_order: List[str]) -> List[ConnectionInfo]:
        """根据层顺序生成连接信息"""
        connections = []
        
        # 如果有 forward 中的顺序信息，使用它
        if layer_order:
            layer_names = [l.name for l in layers]
            ordered = [name for name in layer_order if name in layer_names]
            
            for i in range(len(ordered) - 1):
                connections.append(ConnectionInfo(
                    source=ordered[i],
                    target=ordered[i + 1]
                ))
        else:
            # 否则按定义顺序连接
            for i in range(len(layers) - 1):
                connections.append(ConnectionInfo(
                    source=layers[i].name,
                    target=layers[i + 1].name
                ))
        
        return connections
