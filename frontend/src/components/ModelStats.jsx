import React from 'react';

/**
 * 模型统计信息组件
 */
function ModelStats({ model }) {
    if (!model) return null;

    // 格式化参数数量
    const formatParams = (count) => {
        if (!count) return '0';
        if (count >= 1000000) return `${(count / 1000000).toFixed(2)}M`;
        if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
        return count.toLocaleString();
    };

    // 计算层数
    const layerCount = model.layers?.length || 0;

    // 统计各类型层的数量
    const layerTypeCounts = {};
    model.layers?.forEach(layer => {
        const type = layer.layer_type;
        if (type) {
            // 简化类型名称
            let category = 'Other';
            if (type.includes('Conv')) category = 'Conv';
            else if (type.includes('Linear') || type.includes('Dense')) category = 'FC';
            else if (type.includes('Pool')) category = 'Pool';
            else if (type.includes('Norm')) category = 'Norm';
            else if (type.includes('ReLU') || type.includes('Sigmoid') ||
                type.includes('Tanh') || type.includes('Softmax') ||
                type.includes('GELU')) category = 'Activation';
            else if (type.includes('Dropout')) category = 'Dropout';
            else if (type.includes('LSTM') || type.includes('GRU')) category = 'RNN';
            else if (type.includes('Attention') || type.includes('Transformer')) category = 'Attention';

            layerTypeCounts[category] = (layerTypeCounts[category] || 0) + 1;
        }
    });

    return (
        <div className="model-stats fade-in">
            {/* 模型名称 */}
            <div className="stat-card" style={{ gridColumn: 'span 2' }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px'
                }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        background: model.framework === 'pytorch'
                            ? 'linear-gradient(135deg, #ee4c2c 0%, #ff6b4d 100%)'
                            : 'linear-gradient(135deg, #ff6f00 0%, #ffa726 100%)',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                    }}>
                        {model.framework === 'pytorch' ? '🔥' : '🧠'}
                    </div>
                    <div>
                        <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                            {model.name || 'Model'}
                        </div>
                        <div className="stat-label" style={{ textTransform: 'capitalize' }}>
                            {model.framework}
                        </div>
                    </div>
                </div>
            </div>

            {/* 总参数量 */}
            <div className="stat-card">
                <div className="stat-value">
                    {formatParams(model.total_params)}
                </div>
                <div className="stat-label">Total Params</div>
            </div>

            {/* 层数 */}
            <div className="stat-card">
                <div className="stat-value">
                    {layerCount}
                </div>
                <div className="stat-label">Layers</div>
            </div>

            {/* 层类型分布 */}
            {Object.keys(layerTypeCounts).length > 0 && (
                <div className="stat-card" style={{ gridColumn: 'span 2' }}>
                    <div style={{
                        fontSize: '0.75rem',
                        color: '#707085',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        marginBottom: '8px'
                    }}>
                        Layer Distribution
                    </div>
                    <div style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                        justifyContent: 'center'
                    }}>
                        {Object.entries(layerTypeCounts).map(([type, count]) => (
                            <div
                                key={type}
                                style={{
                                    background: getTypeColor(type) + '20',
                                    border: `1px solid ${getTypeColor(type)}40`,
                                    borderRadius: '6px',
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                }}
                            >
                                <span style={{ color: getTypeColor(type), fontWeight: 600 }}>
                                    {count}
                                </span>
                                <span style={{ color: '#b0b0c0' }}>
                                    {type}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * 获取层类型对应的颜色
 */
function getTypeColor(type) {
    const colors = {
        'Conv': '#3b82f6',
        'FC': '#8b5cf6',
        'Pool': '#06b6d4',
        'Norm': '#22c55e',
        'Activation': '#f97316',
        'Dropout': '#6b7280',
        'RNN': '#eab308',
        'Attention': '#ec4899',
        'Other': '#6b7280',
    };
    return colors[type] || '#6b7280';
}

export default ModelStats;
