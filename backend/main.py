"""
Deep Learning Visualization Tool - FastAPI Backend
提供代码解析和可视化数据 API
"""

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
import json

from parsers import PyTorchParser, TensorFlowParser, NotebookParser

app = FastAPI(
    title="Deep Learning Visualization API",
    description="解析深度学习代码并生成可视化数据",
    version="1.0.0"
)

# 配置 CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 初始化解析器
pytorch_parser = PyTorchParser()
tensorflow_parser = TensorFlowParser()
notebook_parser = NotebookParser()


# ==================== 请求/响应模型 ====================

class CodeParseRequest(BaseModel):
    """代码解析请求"""
    code: str
    framework: Optional[str] = None  # pytorch, tensorflow, auto


class LayerInfoResponse(BaseModel):
    """层信息响应"""
    name: str
    layer_type: str
    params: Dict[str, Any]
    input_shape: Optional[List[int]] = None
    output_shape: Optional[List[int]] = None
    num_params: int = 0
    trainable: bool = True
    children: List[Dict[str, Any]] = []


class ConnectionResponse(BaseModel):
    """连接信息响应"""
    source: str
    target: str
    tensor_shape: Optional[List[int]] = None


class TrainingInfoResponse(BaseModel):
    """训练信息响应"""
    optimizer: Optional[str] = None
    optimizer_params: Dict[str, Any] = {}
    loss_function: Optional[str] = None
    learning_rate: Optional[float] = None
    epochs: Optional[int] = None
    batch_size: Optional[int] = None


class ModelInfoResponse(BaseModel):
    """模型信息响应"""
    name: str
    framework: str
    layers: List[Dict[str, Any]]
    connections: List[Dict[str, Any]]
    training_info: Optional[Dict[str, Any]] = None
    total_params: int = 0
    trainable_params: int = 0


class ParseResponse(BaseModel):
    """解析响应"""
    success: bool
    models: List[ModelInfoResponse] = []
    errors: List[str] = []
    
    # 可视化数据
    graph_data: Optional[Dict[str, Any]] = None


class VisualizationNode(BaseModel):
    """可视化节点"""
    id: str
    type: str
    position: Dict[str, float]
    data: Dict[str, Any]


class VisualizationEdge(BaseModel):
    """可视化边"""
    id: str
    source: str
    target: str
    animated: bool = True
    style: Dict[str, str] = {}


# ==================== API 端点 ====================

@app.get("/")
async def root():
    """API 根路径"""
    return {
        "message": "Deep Learning Visualization API",
        "version": "1.0.0",
        "endpoints": {
            "POST /api/parse": "解析代码字符串",
            "POST /api/upload": "上传文件解析",
            "GET /api/health": "健康检查"
        }
    }


@app.get("/api/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy", "parsers": ["pytorch", "tensorflow", "notebook"]}


@app.post("/api/parse", response_model=ParseResponse)
async def parse_code(request: CodeParseRequest):
    """
    解析深度学习代码
    
    支持 PyTorch 和 TensorFlow/Keras 代码自动检测
    """
    code = request.code
    framework = request.framework
    
    if not code.strip():
        raise HTTPException(status_code=400, detail="Code cannot be empty")
    
    models = []
    errors = []
    
    try:
        if framework == "pytorch":
            models = pytorch_parser.parse(code)
            errors = pytorch_parser.errors
        elif framework == "tensorflow":
            models = tensorflow_parser.parse(code)
            errors = tensorflow_parser.errors
        else:
            # 自动检测框架
            if pytorch_parser.detect_framework(code):
                models.extend(pytorch_parser.parse(code))
                errors.extend(pytorch_parser.errors)
            
            if tensorflow_parser.detect_framework(code):
                models.extend(tensorflow_parser.parse(code))
                errors.extend(tensorflow_parser.errors)
            
            if not models and not errors:
                errors.append("Could not detect deep learning framework. Supported: PyTorch, TensorFlow/Keras")
    
    except Exception as e:
        errors.append(f"Parse error: {str(e)}")
    
    # 转换为响应格式
    model_responses = [model.to_dict() for model in models]
    
    # 生成可视化图数据
    graph_data = None
    if models:
        graph_data = generate_graph_data(models[0])
    
    return ParseResponse(
        success=len(models) > 0,
        models=model_responses,
        errors=errors,
        graph_data=graph_data
    )


@app.post("/api/upload", response_model=ParseResponse)
async def upload_file(file: UploadFile = File(...)):
    """
    上传文件解析
    
    支持 .py 和 .ipynb 文件
    """
    filename = file.filename or ""
    
    if not filename.endswith(('.py', '.ipynb')):
        raise HTTPException(
            status_code=400, 
            detail="Unsupported file type. Supported: .py, .ipynb"
        )
    
    try:
        content = await file.read()
        code = content.decode('utf-8')
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read file: {str(e)}")
    
    models = []
    errors = []
    
    try:
        if filename.endswith('.ipynb'):
            models = notebook_parser.parse(code)
            errors = notebook_parser.errors
        else:
            # .py 文件
            if pytorch_parser.detect_framework(code):
                models.extend(pytorch_parser.parse(code))
                errors.extend(pytorch_parser.errors)
            
            if tensorflow_parser.detect_framework(code):
                models.extend(tensorflow_parser.parse(code))
                errors.extend(tensorflow_parser.errors)
    
    except Exception as e:
        errors.append(f"Parse error: {str(e)}")
    
    model_responses = [model.to_dict() for model in models]
    
    graph_data = None
    if models:
        graph_data = generate_graph_data(models[0])
    
    return ParseResponse(
        success=len(models) > 0,
        models=model_responses,
        errors=errors,
        graph_data=graph_data
    )


# ==================== 辅助函数 ====================

def generate_graph_data(model) -> Dict[str, Any]:
    """
    生成 React Flow 可视化所需的图数据
    
    Args:
        model: ModelInfo 对象
        
    Returns:
        包含 nodes 和 edges 的字典
    """
    nodes = []
    edges = []
    
    # 层类型对应的颜色
    color_map = {
        'Conv': '#3b82f6',      # 蓝色
        'Pool': '#06b6d4',      # 青色
        'Linear': '#8b5cf6',    # 紫色
        'Dense': '#8b5cf6',
        'Norm': '#22c55e',      # 绿色
        'ReLU': '#f97316',      # 橙色
        'Sigmoid': '#f97316',
        'Softmax': '#f97316',
        'GELU': '#f97316',
        'Dropout': '#6b7280',   # 灰色
        'Attention': '#ec4899', # 粉色
        'Transformer': '#ec4899',
        'LSTM': '#eab308',      # 黄色
        'GRU': '#eab308',
        'Embedding': '#ef4444', # 红色
        'Flatten': '#a855f7',   # 紫红色
        'Input': '#10b981',     # 绿色
    }
    
    def get_color(layer_type: str) -> str:
        for key, color in color_map.items():
            if key in layer_type:
                return color
        return '#6b7280'
    
    # 生成节点
    y_offset = 0
    layer_positions = {}
    
    for i, layer in enumerate(model.layers):
        layer_type = layer.layer_type if hasattr(layer, 'layer_type') else layer.get('layer_type', 'Unknown')
        layer_name = layer.name if hasattr(layer, 'name') else layer.get('name', f'layer_{i}')
        layer_params = layer.params if hasattr(layer, 'params') else layer.get('params', {})
        num_params = layer.num_params if hasattr(layer, 'num_params') else layer.get('num_params', 0)
        
        node = {
            'id': layer_name,
            'type': 'custom',
            'position': {'x': 250, 'y': y_offset},
            'data': {
                'label': layer_name,
                'layerType': layer_type,
                'params': layer_params,
                'numParams': num_params,
                'color': get_color(layer_type)
            }
        }
        nodes.append(node)
        layer_positions[layer_name] = y_offset
        y_offset += 120
        
        # 处理子层 (Sequential 等)
        children = layer.children if hasattr(layer, 'children') else layer.get('children', [])
        if children:
            for j, child in enumerate(children):
                child_type = child.layer_type if hasattr(child, 'layer_type') else child.get('layer_type', 'Unknown')
                child_name = f"{layer_name}.{child.name if hasattr(child, 'name') else child.get('name', f'child_{j}')}"
                child_params = child.params if hasattr(child, 'params') else child.get('params', {})
                child_num_params = child.num_params if hasattr(child, 'num_params') else child.get('num_params', 0)
                
                child_node = {
                    'id': child_name,
                    'type': 'custom',
                    'position': {'x': 300, 'y': y_offset},
                    'data': {
                        'label': child_name,
                        'layerType': child_type,
                        'params': child_params,
                        'numParams': child_num_params,
                        'color': get_color(child_type),
                        'isChild': True
                    }
                }
                nodes.append(child_node)
                y_offset += 100
    
    # 生成边
    connections = model.connections if hasattr(model, 'connections') else []
    
    for i, conn in enumerate(connections):
        source = conn.source if hasattr(conn, 'source') else conn.get('source', '')
        target = conn.target if hasattr(conn, 'target') else conn.get('target', '')
        
        edge = {
            'id': f'edge-{i}',
            'source': source,
            'target': target,
            'animated': True,
            'style': {'stroke': '#6366f1', 'strokeWidth': 2}
        }
        edges.append(edge)
    
    return {
        'nodes': nodes,
        'edges': edges,
        'modelInfo': {
            'name': model.name if hasattr(model, 'name') else 'Unknown',
            'framework': model.framework if hasattr(model, 'framework') else 'unknown',
            'totalParams': model.total_params if hasattr(model, 'total_params') else 0,
            'trainableParams': model.trainable_params if hasattr(model, 'trainable_params') else 0
        }
    }


# ==================== 启动入口 ====================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
