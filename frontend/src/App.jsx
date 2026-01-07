import React, { useState, useCallback } from 'react';
import CodeEditor from './components/CodeEditor';
import NetworkGraph from './components/NetworkGraph';
import LayerDetails from './components/LayerDetails';
import TrainingCharts from './components/TrainingCharts';
import ModelStats from './components/ModelStats';
import FileUpload from './components/FileUpload';

// 示例代码
const SAMPLE_PYTORCH_CODE = `import torch
import torch.nn as nn
import torch.optim as optim

class CNN(nn.Module):
    def __init__(self, num_classes=10):
        super(CNN, self).__init__()
        self.conv1 = nn.Conv2d(3, 32, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm2d(32)
        self.relu1 = nn.ReLU()
        self.pool1 = nn.MaxPool2d(2, 2)
        
        self.conv2 = nn.Conv2d(32, 64, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm2d(64)
        self.relu2 = nn.ReLU()
        self.pool2 = nn.MaxPool2d(2, 2)
        
        self.conv3 = nn.Conv2d(64, 128, kernel_size=3, padding=1)
        self.bn3 = nn.BatchNorm2d(128)
        self.relu3 = nn.ReLU()
        self.pool3 = nn.AdaptiveAvgPool2d((1, 1))
        
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128, 256)
        self.dropout = nn.Dropout(0.5)
        self.fc2 = nn.Linear(256, num_classes)
    
    def forward(self, x):
        x = self.pool1(self.relu1(self.bn1(self.conv1(x))))
        x = self.pool2(self.relu2(self.bn2(self.conv2(x))))
        x = self.pool3(self.relu3(self.bn3(self.conv3(x))))
        x = self.flatten(x)
        x = self.dropout(self.fc1(x))
        x = self.fc2(x)
        return x

# Initialize model
model = CNN(num_classes=10)
criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=0.001)

# Training loop
for epoch in range(100):
    # Training code...
    pass
`;

const SAMPLE_TENSORFLOW_CODE = `import tensorflow as tf
from tensorflow.keras import layers, models

# Build Sequential model
model = models.Sequential([
    layers.Conv2D(32, (3, 3), activation='relu', input_shape=(28, 28, 1)),
    layers.BatchNormalization(),
    layers.MaxPooling2D((2, 2)),
    
    layers.Conv2D(64, (3, 3), activation='relu'),
    layers.BatchNormalization(),
    layers.MaxPooling2D((2, 2)),
    
    layers.Conv2D(64, (3, 3), activation='relu'),
    layers.Flatten(),
    layers.Dense(64, activation='relu'),
    layers.Dropout(0.5),
    layers.Dense(10, activation='softmax')
])

# Compile model
model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss='sparse_categorical_crossentropy',
    metrics=['accuracy']
)

# Train model
model.fit(x_train, y_train, epochs=10, batch_size=32)
`;

function App() {
    const [code, setCode] = useState(SAMPLE_PYTORCH_CODE);
    const [parseResult, setParseResult] = useState(null);
    const [selectedLayer, setSelectedLayer] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('graph'); // graph, details, training

    // 解析代码
    const handleParse = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        setSelectedLayer(null);

        try {
            const response = await fetch('/api/parse', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ code }),
            });

            const result = await response.json();

            if (result.success) {
                setParseResult(result);
            } else {
                setError(result.errors?.join(', ') || 'Failed to parse code');
            }
        } catch (err) {
            setError(`Network error: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    }, [code]);

    // 文件上传处理
    const handleFileUpload = useCallback(async (file) => {
        setIsLoading(true);
        setError(null);
        setSelectedLayer(null);

        try {
            // 读取文件内容显示在编辑器中
            const text = await file.text();
            setCode(text);

            // 上传文件解析
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            const result = await response.json();

            if (result.success) {
                setParseResult(result);
            } else {
                setError(result.errors?.join(', ') || 'Failed to parse file');
            }
        } catch (err) {
            setError(`Upload error: ${err.message}`);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // 节点点击处理
    const handleNodeClick = useCallback((event, node) => {
        setSelectedLayer(node.data);
        setActiveTab('details');
    }, []);

    // 加载示例代码
    const loadSample = useCallback((framework) => {
        if (framework === 'pytorch') {
            setCode(SAMPLE_PYTORCH_CODE);
        } else if (framework === 'tensorflow') {
            setCode(SAMPLE_TENSORFLOW_CODE);
        }
        setParseResult(null);
        setSelectedLayer(null);
    }, []);

    return (
        <div className="app">
            {/* Header */}
            <header className="header">
                <div className="header-content">
                    <div className="logo">
                        <div className="logo-icon">DL</div>
                        <span className="logo-text">DL Visualizer</span>
                    </div>

                    <div className="header-actions">
                        <button
                            className="btn btn-secondary"
                            onClick={() => loadSample('pytorch')}
                        >
                            PyTorch 示例
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={() => loadSample('tensorflow')}
                        >
                            TensorFlow 示例
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={handleParse}
                            disabled={isLoading || !code.trim()}
                        >
                            {isLoading ? (
                                <>
                                    <span className="loading-spinner" />
                                    解析中...
                                </>
                            ) : (
                                <>🔍 解析代码</>
                            )}
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="main-content">
                {/* Left Panel - Code Editor */}
                <div className="panel">
                    <div className="panel-header">
                        <div className="panel-title">
                            <span className="panel-title-icon">📝</span>
                            代码编辑器
                        </div>
                        <FileUpload onFileSelect={handleFileUpload} />
                    </div>
                    <div className="panel-content code-editor-container">
                        <CodeEditor
                            value={code}
                            onChange={setCode}
                        />
                    </div>
                </div>

                {/* Right Panel - Visualization */}
                <div className="panel">
                    <div className="panel-header">
                        <div className="panel-title">
                            <span className="panel-title-icon">📊</span>
                            可视化
                        </div>
                        <div className="tabs">
                            <button
                                className={`tab ${activeTab === 'graph' ? 'active' : ''}`}
                                onClick={() => setActiveTab('graph')}
                            >
                                架构图
                            </button>
                            <button
                                className={`tab ${activeTab === 'details' ? 'active' : ''}`}
                                onClick={() => setActiveTab('details')}
                            >
                                层详情
                            </button>
                            <button
                                className={`tab ${activeTab === 'training' ? 'active' : ''}`}
                                onClick={() => setActiveTab('training')}
                            >
                                训练曲线
                            </button>
                        </div>
                    </div>

                    <div className="panel-content">
                        {error && (
                            <div className="error-message fade-in" style={{ margin: '16px' }}>
                                ❌ {error}
                            </div>
                        )}

                        {/* Model Stats */}
                        {parseResult?.models?.[0] && (
                            <ModelStats model={parseResult.models[0]} />
                        )}

                        {/* Visualization Tabs */}
                        {activeTab === 'graph' && (
                            <div className="network-graph-container fade-in">
                                <NetworkGraph
                                    graphData={parseResult?.graph_data}
                                    onNodeClick={handleNodeClick}
                                />
                            </div>
                        )}

                        {activeTab === 'details' && (
                            <LayerDetails
                                layer={selectedLayer}
                                allLayers={parseResult?.models?.[0]?.layers}
                            />
                        )}

                        {activeTab === 'training' && (
                            <TrainingCharts
                                trainingInfo={parseResult?.models?.[0]?.training_info}
                            />
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

export default App;
