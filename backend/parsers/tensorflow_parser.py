"""
TensorFlow/Keras 模型解析器
支持 Sequential API 和 Functional API
"""

import ast
import re
from typing import List, Dict, Any, Optional
from .base_parser import BaseParser, ModelInfo, LayerInfo, ConnectionInfo, TrainingInfo


class TensorFlowLayerVisitor(ast.NodeVisitor):
    """AST 访问器，用于提取 TensorFlow/Keras 层定义"""
    
    # Keras 层类型映射
    LAYER_MAPPING = {
        # 卷积层
        'Conv1D': 'Conv1D',
        'Conv2D': 'Conv2D',
        'Conv3D': 'Conv3D',
        'Conv2DTranspose': 'Conv2DTranspose',
        'SeparableConv2D': 'SeparableConv2D',
        'DepthwiseConv2D': 'DepthwiseConv2D',
        # 池化层
        'MaxPool2D': 'MaxPool2D',
        'MaxPooling2D': 'MaxPool2D',
        'AveragePooling2D': 'AvgPool2D',
        'AvgPool2D': 'AvgPool2D',
        'GlobalAveragePooling2D': 'GlobalAvgPool2D',
        'GlobalMaxPooling2D': 'GlobalMaxPool2D',
        # 全连接
        'Dense': 'Dense',
        # 归一化
        'BatchNormalization': 'BatchNorm',
        'LayerNormalization': 'LayerNorm',
        # 激活函数
        'Activation': 'Activation',
        'ReLU': 'ReLU',
        'LeakyReLU': 'LeakyReLU',
        'Softmax': 'Softmax',
        # Dropout
        'Dropout': 'Dropout',
        'SpatialDropout2D': 'SpatialDropout2D',
        # RNN
        'LSTM': 'LSTM',
        'GRU': 'GRU',
        'SimpleRNN': 'RNN',
        'Bidirectional': 'Bidirectional',
        # 嵌入
        'Embedding': 'Embedding',
        # 其他
        'Flatten': 'Flatten',
        'Reshape': 'Reshape',
        'Concatenate': 'Concatenate',
        'Add': 'Add',
        'Input': 'Input',
        # Transformer
        'MultiHeadAttention': 'MultiHeadAttention',
    }
    
    # 参数名称标准化
    PARAM_NAMES = {
        'Conv2D': ['filters', 'kernel_size', 'strides', 'padding', 'activation', 'use_bias'],
        'Dense': ['units', 'activation', 'use_bias'],
        'MaxPooling2D': ['pool_size', 'strides', 'padding'],
        'Dropout': ['rate'],
        'BatchNormalization': ['axis', 'momentum', 'epsilon'],
        'LSTM': ['units', 'activation', 'recurrent_activation', 'return_sequences', 'return_state'],
        'Embedding': ['input_dim', 'output_dim'],
        'Input': ['shape', 'name'],
    }
    
    def __init__(self):
        self.layers: List[LayerInfo] = []
        self.model_name: str = "KerasModel"
        self.model_type: str = "unknown"  # sequential, functional, subclass
        self.input_layers: List[str] = []
        self.layer_connections: Dict[str, List[str]] = {}  # layer_name -> input_layer_names
    
    def visit_Assign(self, node: ast.Assign) -> None:
        """访问赋值语句"""
        if isinstance(node.value, ast.Call):
            self._process_call(node)
        self.generic_visit(node)
    
    def visit_Expr(self, node: ast.Expr) -> None:
        """访问表达式语句 (用于 model.add())"""
        if isinstance(node.value, ast.Call):
            call = node.value
            func_name = self._get_full_name(call.func)
            
            # 检测 model.add(Layer(...))
            if '.add' in func_name and call.args:
                if isinstance(call.args[0], ast.Call):
                    layer_info = self._parse_layer_call(f"layer_{len(self.layers)}", call.args[0])
                    if layer_info:
                        self.layers.append(layer_info)
                        self.model_type = "sequential"
        
        self.generic_visit(node)
    
    def _process_call(self, node: ast.Assign) -> None:
        """处理函数调用"""
        call = node.value
        func_name = self._get_full_name(call.func)
        var_name = self._get_target_name(node.targets[0])
        
        # 检测 Sequential 模型
        if 'Sequential' in func_name:
            self.model_type = "sequential"
            self.model_name = var_name
            # 解析 Sequential 内的层
            if call.args:
                self._parse_sequential_layers(call.args[0], var_name)
            return
        
        # 检测 Functional API 层调用
        # 例如: x = Dense(64)(input_layer)
        if isinstance(call.func, ast.Call):
            inner_call = call.func
            layer_type = self._extract_layer_type(self._get_full_name(inner_call.func))
            if layer_type:
                self.model_type = "functional"
                params = self._extract_params(inner_call, layer_type)
                
                # 获取输入层
                input_layers = []
                for arg in call.args:
                    input_name = self._get_full_name(arg)
                    if input_name:
                        input_layers.append(input_name)
                
                layer_info = LayerInfo(
                    name=var_name,
                    layer_type=layer_type,
                    params=params
                )
                self.layers.append(layer_info)
                self.layer_connections[var_name] = input_layers
                return
        
        # 检测普通层定义
        layer_type = self._extract_layer_type(func_name)
        if layer_type:
            layer_info = self._parse_layer_call(var_name, call)
            if layer_info:
                self.layers.append(layer_info)
                
                # 如果是 Input 层，记录
                if layer_type == "Input":
                    self.input_layers.append(var_name)
    
    def _parse_sequential_layers(self, arg: ast.AST, model_name: str) -> None:
        """解析 Sequential 构造函数中的层列表"""
        if isinstance(arg, ast.List):
            for i, elt in enumerate(arg.elts):
                if isinstance(elt, ast.Call):
                    layer_info = self._parse_layer_call(f"layer_{i}", elt)
                    if layer_info:
                        self.layers.append(layer_info)
    
    def _parse_layer_call(self, name: str, call: ast.Call) -> Optional[LayerInfo]:
        """解析层调用"""
        func_name = self._get_full_name(call.func)
        layer_type = self._extract_layer_type(func_name)
        
        if layer_type:
            params = self._extract_params(call, layer_type)
            return LayerInfo(
                name=name,
                layer_type=layer_type,
                params=params
            )
        return None
    
    def _extract_layer_type(self, func_name: str) -> Optional[str]:
        """从函数名提取层类型"""
        parts = func_name.split(".")
        for part in reversed(parts):
            if part in self.LAYER_MAPPING:
                return self.LAYER_MAPPING[part]
        return None
    
    def _extract_params(self, call: ast.Call, layer_type: str) -> Dict[str, Any]:
        """提取层参数"""
        params = {}
        param_names = self.PARAM_NAMES.get(layer_type, [])
        
        # 位置参数
        for i, arg in enumerate(call.args):
            if i < len(param_names):
                params[param_names[i]] = self._get_value(arg)
            else:
                params[f"arg_{i}"] = self._get_value(arg)
        
        # 关键字参数
        for keyword in call.keywords:
            if keyword.arg:
                params[keyword.arg] = self._get_value(keyword.value)
        
        return params
    
    def _get_full_name(self, node: ast.AST) -> str:
        """获取节点完整名称"""
        if isinstance(node, ast.Name):
            return node.id
        elif isinstance(node, ast.Attribute):
            return f"{self._get_full_name(node.value)}.{node.attr}"
        elif isinstance(node, ast.Call):
            return self._get_full_name(node.func)
        return ""
    
    def _get_target_name(self, target: ast.AST) -> str:
        """获取赋值目标名称"""
        if isinstance(target, ast.Name):
            return target.id
        elif isinstance(target, ast.Attribute):
            return target.attr
        return f"var_{id(target)}"
    
    def _get_value(self, node: ast.AST) -> Any:
        """从 AST 节点获取值"""
        if isinstance(node, ast.Constant):
            return node.value
        elif isinstance(node, ast.Num):
            return node.n
        elif isinstance(node, ast.Str):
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
        return str(ast.dump(node))


class TensorFlowTrainingVisitor(ast.NodeVisitor):
    """提取 TensorFlow 训练配置"""
    
    OPTIMIZERS = ['Adam', 'SGD', 'RMSprop', 'Adagrad', 'Adadelta', 'Adamax', 'Nadam']
    LOSSES = ['categorical_crossentropy', 'sparse_categorical_crossentropy', 'binary_crossentropy',
              'mse', 'mae', 'CategoricalCrossentropy', 'SparseCategoricalCrossentropy', 'BinaryCrossentropy']
    
    def __init__(self):
        self.training_info = TrainingInfo()
    
    def visit_Call(self, node: ast.Call) -> None:
        """访问函数调用"""
        func_name = self._get_full_name(node.func)
        
        # 检测 model.compile(...)
        if '.compile' in func_name:
            self._parse_compile(node)
        
        # 检测 model.fit(...)
        elif '.fit' in func_name:
            self._parse_fit(node)
        
        self.generic_visit(node)
    
    def _parse_compile(self, node: ast.Call) -> None:
        """解析 compile 调用"""
        for keyword in node.keywords:
            if keyword.arg == 'optimizer':
                opt_value = self._get_value(keyword.value)
                if isinstance(opt_value, str):
                    self.training_info.optimizer = opt_value
                elif isinstance(keyword.value, ast.Call):
                    opt_name = self._get_full_name(keyword.value.func)
                    for opt in self.OPTIMIZERS:
                        if opt in opt_name:
                            self.training_info.optimizer = opt
                            self._extract_optimizer_params(keyword.value)
                            break
            
            elif keyword.arg == 'loss':
                loss_value = self._get_value(keyword.value)
                if isinstance(loss_value, str):
                    self.training_info.loss_function = loss_value
    
    def _parse_fit(self, node: ast.Call) -> None:
        """解析 fit 调用"""
        for keyword in node.keywords:
            if keyword.arg == 'epochs':
                epochs = self._get_value(keyword.value)
                if isinstance(epochs, int):
                    self.training_info.epochs = epochs
            elif keyword.arg == 'batch_size':
                batch_size = self._get_value(keyword.value)
                if isinstance(batch_size, int):
                    self.training_info.batch_size = batch_size
    
    def _extract_optimizer_params(self, node: ast.Call) -> None:
        """提取优化器参数"""
        for keyword in node.keywords:
            value = self._get_value(keyword.value)
            if keyword.arg == 'learning_rate' or keyword.arg == 'lr':
                if isinstance(value, (int, float)):
                    self.training_info.learning_rate = float(value)
            self.training_info.optimizer_params[keyword.arg] = value
    
    def _get_full_name(self, node: ast.AST) -> str:
        """获取节点完整名称"""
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
        elif isinstance(node, ast.Str):
            return node.s
        elif isinstance(node, ast.Name):
            return node.id
        return None


class TensorFlowParser(BaseParser):
    """TensorFlow/Keras 模型解析器"""
    
    def detect_framework(self, code: str) -> bool:
        """检测是否为 TensorFlow/Keras 代码"""
        tf_patterns = [
            r'import\s+tensorflow',
            r'from\s+tensorflow',
            r'import\s+keras',
            r'from\s+keras',
            r'tf\.keras',
        ]
        for pattern in tf_patterns:
            if re.search(pattern, code):
                return True
        return False
    
    def parse(self, code: str) -> List[ModelInfo]:
        """解析 TensorFlow/Keras 代码"""
        try:
            tree = ast.parse(code)
        except SyntaxError as e:
            self.errors.append(f"Syntax error: {e}")
            return []
        
        models = []
        
        # 提取模型结构
        layer_visitor = TensorFlowLayerVisitor()
        layer_visitor.visit(tree)
        
        if layer_visitor.layers:
            # 提取训练配置
            training_visitor = TensorFlowTrainingVisitor()
            training_visitor.visit(tree)
            
            # 生成连接信息
            connections = self._generate_connections(layer_visitor)
            
            # 计算参数数量
            total_params = 0
            for layer in layer_visitor.layers:
                layer.num_params = self.calculate_params(layer)
                total_params += layer.num_params
            
            model_info = ModelInfo(
                name=layer_visitor.model_name,
                framework="tensorflow",
                layers=layer_visitor.layers,
                connections=connections,
                training_info=training_visitor.training_info,
                total_params=total_params,
                trainable_params=total_params
            )
            models.append(model_info)
        
        return models
    
    def _generate_connections(self, visitor: TensorFlowLayerVisitor) -> List[ConnectionInfo]:
        """生成连接信息"""
        connections = []
        
        if visitor.model_type == "functional":
            # Functional API: 使用记录的连接信息
            for layer_name, inputs in visitor.layer_connections.items():
                for input_name in inputs:
                    connections.append(ConnectionInfo(
                        source=input_name,
                        target=layer_name
                    ))
        else:
            # Sequential: 按顺序连接
            for i in range(len(visitor.layers) - 1):
                connections.append(ConnectionInfo(
                    source=visitor.layers[i].name,
                    target=visitor.layers[i + 1].name
                ))
        
        return connections
