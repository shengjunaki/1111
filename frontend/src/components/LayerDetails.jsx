import React from 'react';

/**
 * 层详情组件
 * 显示选中层的详细参数信息
 */
function LayerDetails({ layer, allLayers }) {
    // 空状态
    if (!layer) {
        return (
            <div className="layer-details">
                <div className="layer-details-empty">
                    <div className="layer-details-empty-icon">👆</div>
                    <h4 style={{ color: '#b0b0c0', marginBottom: '8px' }}>选择一个层查看详情</h4>
                    <p style={{ fontSize: '0.875rem' }}>
                        在架构图中点击任意层节点
                    </p>
                </div>

                {/* 显示所有层的列表 */}
                {allLayers && allLayers.length > 0 && (
                    <div style={{ marginTop: '24px' }}>
                        <h4 style={{
                            color: '#f0f0f5',
                            marginBottom: '12px',
                            fontSize: '0.875rem',
                            fontWeight: 600
                        }}>
                            所有层 ({allLayers.length})
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {allLayers.map((l, index) => (
                                <LayerListItem key={index} layer={l} />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // 格式化参数值
    const formatValue = (value) => {
        if (value === null || value === undefined) return 'None';
        if (typeof value === 'boolean') return value ? 'True' : 'False';
        if (typeof value === 'object') return JSON.stringify(value);
        return String(value);
    };

    // 格式化参数数量
    const formatParamCount = (count) => {
        if (!count) return '0';
        if (count >= 1000000) return `${(count / 1000000).toFixed(2)}M`;
        if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
        return count.toLocaleString();
    };

    return (
        <div className="layer-details fade-in">
            <div className="layer-info-card">
                <div className="layer-info-header">
                    <div
                        className="layer-info-color"
                        style={{ background: layer.color || '#6366f1' }}
                    />
                    <div className="layer-info-title">
                        <div className="layer-info-name">{layer.label}</div>
                        <div className="layer-info-type">{layer.layerType}</div>
                    </div>
                    {layer.numParams > 0 && (
                        <div style={{
                            background: 'rgba(99, 102, 241, 0.2)',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '0.875rem',
                            color: '#818cf8',
                            fontWeight: 600,
                        }}>
                            {formatParamCount(layer.numParams)} 参数
                        </div>
                    )}
                </div>

                {/* 参数表格 */}
                {layer.params && Object.keys(layer.params).length > 0 && (
                    <div>
                        <h5 style={{
                            color: '#b0b0c0',
                            marginBottom: '12px',
                            fontSize: '0.75rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>
                            配置参数
                        </h5>
                        <table className="layer-params-table">
                            <tbody>
                                {Object.entries(layer.params).map(([key, value]) => (
                                    <tr key={key}>
                                        <td>{key}</td>
                                        <td>{formatValue(value)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* 形状信息 */}
                {(layer.input_shape || layer.output_shape) && (
                    <div style={{ marginTop: '16px' }}>
                        <h5 style={{
                            color: '#b0b0c0',
                            marginBottom: '12px',
                            fontSize: '0.75rem',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                        }}>
                            张量形状
                        </h5>
                        <div style={{ display: 'flex', gap: '16px' }}>
                            {layer.input_shape && (
                                <div style={{
                                    background: 'rgba(34, 197, 94, 0.1)',
                                    border: '1px solid rgba(34, 197, 94, 0.3)',
                                    borderRadius: '6px',
                                    padding: '8px 12px',
                                    flex: 1,
                                }}>
                                    <div style={{ fontSize: '0.7rem', color: '#22c55e', marginBottom: '4px' }}>
                                        输入
                                    </div>
                                    <div style={{ fontFamily: "'JetBrains Mono', monospace", color: '#f0f0f5' }}>
                                        {JSON.stringify(layer.input_shape)}
                                    </div>
                                </div>
                            )}
                            {layer.output_shape && (
                                <div style={{
                                    background: 'rgba(99, 102, 241, 0.1)',
                                    border: '1px solid rgba(99, 102, 241, 0.3)',
                                    borderRadius: '6px',
                                    padding: '8px 12px',
                                    flex: 1,
                                }}>
                                    <div style={{ fontSize: '0.7rem', color: '#6366f1', marginBottom: '4px' }}>
                                        输出
                                    </div>
                                    <div style={{ fontFamily: "'JetBrains Mono', monospace", color: '#f0f0f5' }}>
                                        {JSON.stringify(layer.output_shape)}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* 层类型说明 */}
            <LayerTypeInfo type={layer.layerType} />
        </div>
    );
}

/**
 * 层列表项组件
 */
function LayerListItem({ layer }) {
    return (
        <div style={{
            background: 'rgba(37, 37, 64, 0.5)',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
        }}>
            <div style={{
                width: '4px',
                height: '24px',
                borderRadius: '2px',
                background: getLayerColor(layer.layer_type),
            }} />
            <div style={{ flex: 1 }}>
                <div style={{
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    color: '#f0f0f5'
                }}>
                    {layer.name}
                </div>
                <div style={{
                    fontSize: '0.75rem',
                    color: getLayerColor(layer.layer_type)
                }}>
                    {layer.layer_type}
                </div>
            </div>
            {layer.num_params > 0 && (
                <div style={{
                    fontSize: '0.7rem',
                    color: '#707085',
                    fontFamily: "'JetBrains Mono', monospace",
                }}>
                    {layer.num_params.toLocaleString()}
                </div>
            )}
        </div>
    );
}

/**
 * 层类型说明组件
 */
function LayerTypeInfo({ type }) {
    const typeDescriptions = {
        'Conv2d': '二维卷积层，用于提取图像的空间特征。通过滑动卷积核在输入上进行卷积运算。',
        'Conv1d': '一维卷积层，用于序列数据的特征提取，如文本或音频处理。',
        'Linear': '全连接层（线性层），将输入与权重矩阵相乘并加上偏置。',
        'Dense': '全连接层，TensorFlow/Keras 中的线性变换层。',
        'MaxPool2d': '二维最大池化层，通过取区域内最大值来降低空间维度。',
        'AvgPool2d': '二维平均池化层，通过取区域内平均值来降低空间维度。',
        'BatchNorm2d': '批归一化层，对每个小批量进行归一化，加速训练并稳定网络。',
        'BatchNorm': '批归一化层，标准化输入以加快训练速度。',
        'ReLU': '修正线性单元激活函数，将负值置零，是最常用的激活函数之一。',
        'Dropout': '随机失活层，训练时随机将部分神经元输出置零，防止过拟合。',
        'LSTM': '长短期记忆网络，用于处理序列数据，能够学习长期依赖关系。',
        'GRU': '门控循环单元，LSTM 的简化版本，参数更少但性能相近。',
        'Embedding': '嵌入层，将离散的整数索引映射到连续的向量空间。',
        'Flatten': '展平层，将多维张量展平为一维向量。',
        'Softmax': 'Softmax 激活函数，将输出转换为概率分布，常用于分类任务的输出层。',
        'MultiheadAttention': '多头注意力机制，Transformer 架构的核心组件。',
    };

    const description = typeDescriptions[type];

    if (!description) return null;

    return (
        <div style={{
            background: 'rgba(6, 182, 212, 0.1)',
            border: '1px solid rgba(6, 182, 212, 0.2)',
            borderRadius: '10px',
            padding: '12px 16px',
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px'
            }}>
                <span style={{ fontSize: '1rem' }}>💡</span>
                <span style={{
                    fontSize: '0.75rem',
                    color: '#06b6d4',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                }}>
                    层类型说明
                </span>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#b0b0c0', lineHeight: 1.6 }}>
                {description}
            </p>
        </div>
    );
}

/**
 * 获取层类型对应的颜色
 */
function getLayerColor(type) {
    const colorMap = {
        'Conv': '#3b82f6',
        'Pool': '#06b6d4',
        'Linear': '#8b5cf6',
        'Dense': '#8b5cf6',
        'Norm': '#22c55e',
        'ReLU': '#f97316',
        'Sigmoid': '#f97316',
        'Softmax': '#f97316',
        'Dropout': '#6b7280',
        'LSTM': '#eab308',
        'GRU': '#eab308',
        'Embedding': '#ef4444',
        'Attention': '#ec4899',
        'Flatten': '#a855f7',
    };

    for (const [key, color] of Object.entries(colorMap)) {
        if (type && type.includes(key)) {
            return color;
        }
    }
    return '#6b7280';
}

export default LayerDetails;
