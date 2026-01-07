# Deep Learning Visualization Tool

🧠 一个用于分析和可视化深度学习代码的交互式工具。

## 功能特性

- ✅ **代码解析**: 支持 PyTorch 和 TensorFlow/Keras 代码
- ✅ **文件支持**: 支持 `.py` 文件和 `.ipynb` Jupyter Notebook
- ✅ **网络架构图**: 使用 React Flow 绘制交互式神经网络结构图
- ✅ **层详情展示**: 点击节点查看层参数详情
- ✅ **训练曲线**: 使用 Plotly 可视化训练过程
- ✅ **现代 UI**: 深色主题，流畅动画

## 技术栈

### 后端
- Python 3.10+
- FastAPI
- AST (代码解析)
- nbformat (Notebook 解析)

### 前端
- React 18
- Vite 5
- React Flow (架构图)
- Plotly.js (图表)
- Monaco Editor (代码编辑器)

## 快速开始

### 1. 启动后端

```bash
cd backend

# 创建虚拟环境 (推荐)
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# 安装依赖
pip install -r requirements.txt

# 启动服务器
python main.py
```

后端将运行在 http://localhost:8000

### 2. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端将运行在 http://localhost:3000

## 使用说明

1. 在左侧代码编辑器中输入 PyTorch 或 TensorFlow 代码
2. 点击"解析代码"按钮
3. 右侧将显示:
   - **架构图**: 神经网络层级结构
   - **层详情**: 点击层节点查看参数
   - **训练曲线**: 如果代码包含训练配置

## 支持的层类型

### PyTorch
- Conv1d, Conv2d, Conv3d
- MaxPool2d, AvgPool2d, AdaptiveAvgPool2d
- Linear
- BatchNorm1d, BatchNorm2d, LayerNorm
- ReLU, LeakyReLU, Sigmoid, Tanh, Softmax, GELU
- Dropout, Dropout2d
- LSTM, GRU
- Embedding
- MultiheadAttention, Transformer

### TensorFlow/Keras
- Conv1D, Conv2D, Conv3D
- MaxPooling2D, AveragePooling2D, GlobalAveragePooling2D
- Dense
- BatchNormalization, LayerNormalization
- Activation, ReLU, LeakyReLU, Softmax
- Dropout, SpatialDropout2D
- LSTM, GRU, Bidirectional
- Embedding
- MultiHeadAttention

## 项目结构

```
dl-visualizer/
├── backend/
│   ├── main.py              # FastAPI 服务器
│   ├── requirements.txt     # Python 依赖
│   └── parsers/
│       ├── __init__.py
│       ├── base_parser.py   # 基础解析器
│       ├── pytorch_parser.py    # PyTorch 解析器
│       ├── tensorflow_parser.py # TensorFlow 解析器
│       └── notebook_parser.py   # Notebook 解析器
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles/
        │   └── index.css
        └── components/
            ├── CodeEditor.jsx
            ├── NetworkGraph.jsx
            ├── LayerDetails.jsx
            ├── TrainingCharts.jsx
            ├── ModelStats.jsx
            └── FileUpload.jsx
```

## API 文档

启动后端后访问 http://localhost:8000/docs 查看 Swagger API 文档。

### 主要接口

- `POST /api/parse` - 解析代码字符串
- `POST /api/upload` - 上传文件解析
- `GET /api/health` - 健康检查

## 示例代码

### PyTorch CNN

```python
import torch.nn as nn

class CNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(3, 32, 3, padding=1)
        self.bn1 = nn.BatchNorm2d(32)
        self.relu = nn.ReLU()
        self.pool = nn.MaxPool2d(2, 2)
        self.fc = nn.Linear(32 * 16 * 16, 10)
    
    def forward(self, x):
        x = self.pool(self.relu(self.bn1(self.conv1(x))))
        x = x.view(x.size(0), -1)
        return self.fc(x)
```

### TensorFlow Sequential

```python
from tensorflow.keras import layers, models

model = models.Sequential([
    layers.Conv2D(32, (3, 3), activation='relu', input_shape=(28, 28, 1)),
    layers.MaxPooling2D((2, 2)),
    layers.Flatten(),
    layers.Dense(64, activation='relu'),
    layers.Dense(10, activation='softmax')
])
```

## License

MIT
