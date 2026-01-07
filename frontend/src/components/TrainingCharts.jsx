import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';

/**
 * 训练曲线可视化组件
 * 显示 loss 和 accuracy 曲线
 */
function TrainingCharts({ trainingInfo, trainingLogs }) {
    // 生成模拟训练数据（用于演示）
    const demoData = useMemo(() => {
        const epochs = trainingInfo?.epochs || 50;
        const epochArray = Array.from({ length: epochs }, (_, i) => i + 1);

        // 模拟 loss 曲线 (指数衰减 + 噪声)
        const loss = epochArray.map(e => {
            const base = 2.5 * Math.exp(-0.05 * e) + 0.1;
            const noise = (Math.random() - 0.5) * 0.1;
            return Math.max(0.05, base + noise);
        });

        // 模拟 accuracy 曲线 (对数增长 + 噪声)
        const accuracy = epochArray.map(e => {
            const base = 0.95 - 0.85 * Math.exp(-0.08 * e);
            const noise = (Math.random() - 0.5) * 0.02;
            return Math.min(0.99, Math.max(0.1, base + noise));
        });

        // 模拟验证集曲线
        const valLoss = loss.map(l => l + 0.1 + Math.random() * 0.1);
        const valAccuracy = accuracy.map(a => Math.max(0.1, a - 0.02 - Math.random() * 0.02));

        return {
            epochs: epochArray,
            loss,
            accuracy,
            valLoss,
            valAccuracy,
        };
    }, [trainingInfo]);

    // 使用真实日志数据或演示数据
    const data = trainingLogs || demoData;

    // 检查是否有训练配置
    const hasTrainingInfo = trainingInfo && (
        trainingInfo.optimizer ||
        trainingInfo.loss_function ||
        trainingInfo.epochs
    );

    // Plotly 主题配置
    const plotlyTheme = {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'rgba(26, 26, 46, 0.5)',
        font: {
            color: '#b0b0c0',
            family: "'Inter', sans-serif"
        },
        xaxis: {
            gridcolor: 'rgba(255,255,255,0.05)',
            linecolor: 'rgba(255,255,255,0.1)',
            tickcolor: 'rgba(255,255,255,0.1)',
        },
        yaxis: {
            gridcolor: 'rgba(255,255,255,0.05)',
            linecolor: 'rgba(255,255,255,0.1)',
            tickcolor: 'rgba(255,255,255,0.1)',
        },
        margin: { l: 50, r: 20, t: 40, b: 40 },
    };

    // 空状态
    if (!hasTrainingInfo && !trainingLogs) {
        return (
            <div className="training-charts-container">
                <div className="chart-placeholder">
                    <div className="chart-placeholder-icon">📈</div>
                    <h4 style={{ color: '#b0b0c0', marginBottom: '8px' }}>暂无训练数据</h4>
                    <p style={{ fontSize: '0.875rem', maxWidth: '300px' }}>
                        解析包含训练循环的代码后，这里将显示训练配置和模拟曲线
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="training-charts-container fade-in">
            {/* 训练配置卡片 */}
            {hasTrainingInfo && (
                <div style={{
                    background: 'rgba(37, 37, 64, 0.5)',
                    borderRadius: '12px',
                    padding: '16px',
                    marginBottom: '16px',
                }}>
                    <h4 style={{
                        color: '#f0f0f5',
                        marginBottom: '12px',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}>
                        ⚙️ 训练配置
                    </h4>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                        gap: '12px'
                    }}>
                        {trainingInfo.optimizer && (
                            <ConfigItem
                                label="优化器"
                                value={trainingInfo.optimizer}
                                color="#8b5cf6"
                            />
                        )}
                        {trainingInfo.loss_function && (
                            <ConfigItem
                                label="损失函数"
                                value={trainingInfo.loss_function}
                                color="#ef4444"
                            />
                        )}
                        {trainingInfo.learning_rate && (
                            <ConfigItem
                                label="学习率"
                                value={trainingInfo.learning_rate}
                                color="#22c55e"
                            />
                        )}
                        {trainingInfo.epochs && (
                            <ConfigItem
                                label="Epochs"
                                value={trainingInfo.epochs}
                                color="#06b6d4"
                            />
                        )}
                        {trainingInfo.batch_size && (
                            <ConfigItem
                                label="Batch Size"
                                value={trainingInfo.batch_size}
                                color="#f59e0b"
                            />
                        )}
                    </div>
                </div>
            )}

            {/* Loss 曲线 */}
            <div style={{ marginBottom: '16px' }}>
                <Plot
                    data={[
                        {
                            x: data.epochs,
                            y: data.loss,
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Training Loss',
                            line: {
                                color: '#ef4444',
                                width: 2,
                                shape: 'spline',
                            },
                            fill: 'tozeroy',
                            fillcolor: 'rgba(239, 68, 68, 0.1)',
                        },
                        ...(data.valLoss ? [{
                            x: data.epochs,
                            y: data.valLoss,
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Validation Loss',
                            line: {
                                color: '#f97316',
                                width: 2,
                                dash: 'dash',
                                shape: 'spline',
                            },
                        }] : []),
                    ]}
                    layout={{
                        ...plotlyTheme,
                        title: {
                            text: 'Loss 曲线',
                            font: { color: '#f0f0f5', size: 14 },
                        },
                        xaxis: {
                            ...plotlyTheme.xaxis,
                            title: 'Epoch'
                        },
                        yaxis: {
                            ...plotlyTheme.yaxis,
                            title: 'Loss'
                        },
                        showlegend: true,
                        legend: {
                            x: 1,
                            y: 1,
                            xanchor: 'right',
                            bgcolor: 'rgba(26, 26, 46, 0.8)',
                            bordercolor: 'rgba(255,255,255,0.1)',
                            borderwidth: 1,
                        },
                        hovermode: 'x unified',
                    }}
                    config={{
                        displayModeBar: true,
                        displaylogo: false,
                        modeBarButtonsToRemove: ['lasso2d', 'select2d'],
                    }}
                    style={{ width: '100%', height: '280px' }}
                />
            </div>

            {/* Accuracy 曲线 */}
            <div>
                <Plot
                    data={[
                        {
                            x: data.epochs,
                            y: data.accuracy,
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Training Accuracy',
                            line: {
                                color: '#22c55e',
                                width: 2,
                                shape: 'spline',
                            },
                            fill: 'tozeroy',
                            fillcolor: 'rgba(34, 197, 94, 0.1)',
                        },
                        ...(data.valAccuracy ? [{
                            x: data.epochs,
                            y: data.valAccuracy,
                            type: 'scatter',
                            mode: 'lines',
                            name: 'Validation Accuracy',
                            line: {
                                color: '#06b6d4',
                                width: 2,
                                dash: 'dash',
                                shape: 'spline',
                            },
                        }] : []),
                    ]}
                    layout={{
                        ...plotlyTheme,
                        title: {
                            text: 'Accuracy 曲线',
                            font: { color: '#f0f0f5', size: 14 },
                        },
                        xaxis: {
                            ...plotlyTheme.xaxis,
                            title: 'Epoch'
                        },
                        yaxis: {
                            ...plotlyTheme.yaxis,
                            title: 'Accuracy',
                            range: [0, 1],
                        },
                        showlegend: true,
                        legend: {
                            x: 1,
                            y: 0,
                            xanchor: 'right',
                            bgcolor: 'rgba(26, 26, 46, 0.8)',
                            bordercolor: 'rgba(255,255,255,0.1)',
                            borderwidth: 1,
                        },
                        hovermode: 'x unified',
                    }}
                    config={{
                        displayModeBar: true,
                        displaylogo: false,
                        modeBarButtonsToRemove: ['lasso2d', 'select2d'],
                    }}
                    style={{ width: '100%', height: '280px' }}
                />
            </div>

            {/* 提示信息 */}
            {!trainingLogs && (
                <div style={{
                    marginTop: '16px',
                    padding: '12px 16px',
                    background: 'rgba(99, 102, 241, 0.1)',
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    borderRadius: '8px',
                    fontSize: '0.8rem',
                    color: '#818cf8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                }}>
                    <span>ℹ️</span>
                    <span>当前显示的是基于训练配置生成的模拟曲线。上传包含训练输出的 Notebook 可以显示实际训练数据。</span>
                </div>
            )}
        </div>
    );
}

/**
 * 配置项组件
 */
function ConfigItem({ label, value, color }) {
    return (
        <div style={{
            background: `${color}15`,
            border: `1px solid ${color}30`,
            borderRadius: '8px',
            padding: '10px 12px',
        }}>
            <div style={{
                fontSize: '0.7rem',
                color: color,
                marginBottom: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                fontWeight: 500,
            }}>
                {label}
            </div>
            <div style={{
                fontSize: '0.9rem',
                color: '#f0f0f5',
                fontWeight: 600,
                fontFamily: "'JetBrains Mono', monospace",
            }}>
                {typeof value === 'number' && value < 0.01
                    ? value.toExponential(2)
                    : String(value)}
            </div>
        </div>
    );
}

export default TrainingCharts;
