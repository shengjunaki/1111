"""
基础解析器抽象类
定义统一的解析接口和数据结构
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional
from enum import Enum


class LayerType(str, Enum):
    """神经网络层类型枚举"""
    # 卷积层
    CONV1D = "Conv1d"
    CONV2D = "Conv2d"
    CONV3D = "Conv3d"
    CONV_TRANSPOSE2D = "ConvTranspose2d"
    
    # 池化层
    MAX_POOL1D = "MaxPool1d"
    MAX_POOL2D = "MaxPool2d"
    AVG_POOL2D = "AvgPool2d"
    ADAPTIVE_AVG_POOL2D = "AdaptiveAvgPool2d"
    GLOBAL_AVG_POOL = "GlobalAveragePooling"
    
    # 全连接层
    LINEAR = "Linear"
    DENSE = "Dense"
    
    # 归一化层
    BATCH_NORM1D = "BatchNorm1d"
    BATCH_NORM2D = "BatchNorm2d"
    LAYER_NORM = "LayerNorm"
    
    # 激活函数
    RELU = "ReLU"
    LEAKY_RELU = "LeakyReLU"
    SIGMOID = "Sigmoid"
    TANH = "Tanh"
    SOFTMAX = "Softmax"
    GELU = "GELU"
    
    # Dropout
    DROPOUT = "Dropout"
    DROPOUT2D = "Dropout2d"
    
    # 容器
    SEQUENTIAL = "Sequential"
    MODULE_LIST = "ModuleList"
    
    # Transformer
    ATTENTION = "MultiheadAttention"
    TRANSFORMER = "Transformer"
    TRANSFORMER_ENCODER = "TransformerEncoder"
    TRANSFORMER_DECODER = "TransformerDecoder"
    
    # RNN
    LSTM = "LSTM"
    GRU = "GRU"
    RNN = "RNN"
    
    # 嵌入层
    EMBEDDING = "Embedding"
    
    # 其他
    FLATTEN = "Flatten"
    RESHAPE = "Reshape"
    CONCATENATE = "Concatenate"
    ADD = "Add"
    UNKNOWN = "Unknown"


@dataclass
class LayerInfo:
    """层信息数据类"""
    name: str                           # 层名称 (例如: self.conv1)
    layer_type: str                     # 层类型 (例如: Conv2d)
    params: Dict[str, Any] = field(default_factory=dict)  # 层参数
    input_shape: Optional[List[int]] = None   # 输入形状
    output_shape: Optional[List[int]] = None  # 输出形状
    num_params: int = 0                 # 参数数量
    trainable: bool = True              # 是否可训练
    children: List['LayerInfo'] = field(default_factory=list)  # 子层
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典"""
        return {
            "name": self.name,
            "layer_type": self.layer_type,
            "params": self.params,
            "input_shape": self.input_shape,
            "output_shape": self.output_shape,
            "num_params": self.num_params,
            "trainable": self.trainable,
            "children": [child.to_dict() for child in self.children]
        }


@dataclass
class ConnectionInfo:
    """层连接信息"""
    source: str          # 源层名称
    target: str          # 目标层名称
    tensor_shape: Optional[List[int]] = None  # 张量形状


@dataclass
class TrainingInfo:
    """训练配置信息"""
    optimizer: Optional[str] = None
    optimizer_params: Dict[str, Any] = field(default_factory=dict)
    loss_function: Optional[str] = None
    learning_rate: Optional[float] = None
    epochs: Optional[int] = None
    batch_size: Optional[int] = None


@dataclass
class ModelInfo:
    """模型完整信息"""
    name: str                                      # 模型名称
    framework: str                                 # 框架 (pytorch/tensorflow)
    layers: List[LayerInfo] = field(default_factory=list)
    connections: List[ConnectionInfo] = field(default_factory=list)
    training_info: Optional[TrainingInfo] = None
    total_params: int = 0
    trainable_params: int = 0
    
    def to_dict(self) -> Dict[str, Any]:
        """转换为字典用于 JSON 序列化"""
        return {
            "name": self.name,
            "framework": self.framework,
            "layers": [layer.to_dict() for layer in self.layers],
            "connections": [
                {"source": c.source, "target": c.target, "tensor_shape": c.tensor_shape}
                for c in self.connections
            ],
            "training_info": {
                "optimizer": self.training_info.optimizer,
                "optimizer_params": self.training_info.optimizer_params,
                "loss_function": self.training_info.loss_function,
                "learning_rate": self.training_info.learning_rate,
                "epochs": self.training_info.epochs,
                "batch_size": self.training_info.batch_size
            } if self.training_info else None,
            "total_params": self.total_params,
            "trainable_params": self.trainable_params
        }


class BaseParser(ABC):
    """
    基础解析器抽象类
    所有框架特定的解析器都需要继承此类
    """
    
    def __init__(self):
        self.models: List[ModelInfo] = []
        self.errors: List[str] = []
    
    @abstractmethod
    def parse(self, code: str) -> List[ModelInfo]:
        """
        解析代码字符串
        
        Args:
            code: Python 代码字符串
            
        Returns:
            解析出的模型信息列表
        """
        pass
    
    @abstractmethod
    def detect_framework(self, code: str) -> bool:
        """
        检测代码是否使用本解析器支持的框架
        
        Args:
            code: Python 代码字符串
            
        Returns:
            是否匹配
        """
        pass
    
    def parse_file(self, filepath: str) -> List[ModelInfo]:
        """
        解析 Python 文件
        
        Args:
            filepath: 文件路径
            
        Returns:
            解析出的模型信息列表
        """
        with open(filepath, 'r', encoding='utf-8') as f:
            code = f.read()
        return self.parse(code)
    
    def get_layer_color(self, layer_type: str) -> str:
        """
        根据层类型返回可视化颜色
        
        Args:
            layer_type: 层类型字符串
            
        Returns:
            十六进制颜色代码
        """
        color_map = {
            # 卷积层 - 蓝色系
            "Conv": "#3b82f6",
            # 池化层 - 青色系
            "Pool": "#06b6d4",
            # 全连接层 - 紫色系
            "Linear": "#8b5cf6",
            "Dense": "#8b5cf6",
            # 归一化 - 绿色系
            "Norm": "#22c55e",
            # 激活函数 - 橙色系
            "ReLU": "#f97316",
            "Sigmoid": "#f97316",
            "Tanh": "#f97316",
            "Softmax": "#f97316",
            "GELU": "#f97316",
            # Dropout - 灰色
            "Dropout": "#6b7280",
            # Transformer - 粉色
            "Attention": "#ec4899",
            "Transformer": "#ec4899",
            # RNN - 黄色系
            "LSTM": "#eab308",
            "GRU": "#eab308",
            "RNN": "#eab308",
            # 嵌入层 - 红色
            "Embedding": "#ef4444",
        }
        
        for key, color in color_map.items():
            if key in layer_type:
                return color
        return "#6b7280"  # 默认灰色
    
    def calculate_params(self, layer: LayerInfo) -> int:
        """
        计算层的参数数量
        
        Args:
            layer: 层信息
            
        Returns:
            参数数量
        """
        params = layer.params
        layer_type = layer.layer_type
        
        def safe_int(value, default=0):
            """安全转换为整数"""
            if value is None:
                return default
            if isinstance(value, (int, float)):
                return int(value)
            if isinstance(value, str):
                try:
                    return int(value)
                except ValueError:
                    return default
            return default
        
        def safe_bool(value, default=True):
            """安全转换为布尔值"""
            if value is None:
                return default
            if isinstance(value, bool):
                return value
            if isinstance(value, str):
                return value.lower() not in ('false', '0', 'no')
            return bool(value)
        
        try:
            if "Conv2d" in layer_type:
                in_ch = safe_int(params.get("in_channels", 0))
                out_ch = safe_int(params.get("out_channels", 0))
                kernel = params.get("kernel_size", 3)
                if isinstance(kernel, (list, tuple)):
                    kernel = safe_int(kernel[0], 3) * safe_int(kernel[1], 3)
                else:
                    k = safe_int(kernel, 3)
                    kernel = k * k
                bias = 1 if safe_bool(params.get("bias", True)) else 0
                return in_ch * out_ch * kernel + out_ch * bias
                
            elif "Linear" in layer_type or "Dense" in layer_type:
                in_features = safe_int(params.get("in_features", params.get("units", 0)))
                out_features = safe_int(params.get("out_features", params.get("units", 0)))
                bias = 1 if safe_bool(params.get("bias", params.get("use_bias", True))) else 0
                return in_features * out_features + out_features * bias
                
            elif "BatchNorm" in layer_type:
                features = safe_int(params.get("num_features", 0))
                return features * 4  # gamma, beta, running_mean, running_var
                
            elif "Embedding" in layer_type:
                num_embeddings = safe_int(params.get("num_embeddings", 0))
                embedding_dim = safe_int(params.get("embedding_dim", 0))
                return num_embeddings * embedding_dim
                
            elif "LSTM" in layer_type:
                input_size = safe_int(params.get("input_size", 0))
                hidden_size = safe_int(params.get("hidden_size", 0))
                num_layers = safe_int(params.get("num_layers", 1), 1)
                bidirectional = 2 if safe_bool(params.get("bidirectional", False), False) else 1
                # LSTM has 4 gates
                return 4 * ((input_size * hidden_size) + (hidden_size * hidden_size) + hidden_size * 2) * num_layers * bidirectional
        except Exception:
            # 如果计算失败，返回 0
            pass
            
        return 0
