import React, { useCallback, useMemo } from 'react';
import ReactFlow, {
    Controls,
    MiniMap,
    Background,
    useNodesState,
    useEdgesState,
    Handle,
    Position,
} from 'reactflow';
import 'reactflow/dist/style.css';

/**
 * 张量形状可视化组件
 * 根据维度绘制对应的形状图示
 */
function TensorShapeVisualizer({ shape, color }) {
    if (!shape || shape.length === 0) return null;

    // 限制显示的格子数量，避免过大
    const maxCells = 6;
    const cellSize = 6;
    const cellGap = 1;

    // 根据维度数量选择不同的渲染方式
    const dims = shape.length;

    // 一维: 一行格子
    if (dims === 1) {
        const cols = Math.min(shape[0], maxCells);
        const hasMore = shape[0] > maxCells;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: `${cellGap}px` }}>
                    {Array(cols).fill(0).map((_, i) => (
                        <div
                            key={i}
                            style={{
                                width: cellSize,
                                height: cellSize,
                                background: color,
                                borderRadius: 1,
                                opacity: 0.8,
                            }}
                        />
                    ))}
                    {hasMore && <span style={{ fontSize: '8px', color: '#707085' }}>...</span>}
                </div>
                <div style={{ fontSize: '7px', color: '#707085', marginTop: 2 }}>
                    [{shape[0]}]
                </div>
            </div>
        );
    }

    // 二维: 表格形式
    if (dims === 2) {
        const rows = Math.min(shape[0], maxCells);
        const cols = Math.min(shape[1], maxCells);
        const hasMoreRows = shape[0] > maxCells;
        const hasMoreCols = shape[1] > maxCells;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${cellGap}px` }}>
                    {Array(rows).fill(0).map((_, r) => (
                        <div key={r} style={{ display: 'flex', gap: `${cellGap}px` }}>
                            {Array(cols).fill(0).map((_, c) => (
                                <div
                                    key={c}
                                    style={{
                                        width: cellSize,
                                        height: cellSize,
                                        background: color,
                                        borderRadius: 1,
                                        opacity: 0.7 + (r * 0.03),
                                    }}
                                />
                            ))}
                            {hasMoreCols && <span style={{ fontSize: '6px', color: '#707085' }}>⋯</span>}
                        </div>
                    ))}
                    {hasMoreRows && (
                        <div style={{ fontSize: '6px', color: '#707085', textAlign: 'center' }}>⋮</div>
                    )}
                </div>
                <div style={{ fontSize: '7px', color: '#707085', marginTop: 2 }}>
                    [{shape[0]}×{shape[1]}]
                </div>
            </div>
        );
    }

    // 三维: 多个表格叠加（带透视效果）
    if (dims === 3) {
        const depth = Math.min(shape[0], 4);
        const rows = Math.min(shape[1], 4);
        const cols = Math.min(shape[2], 4);
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ position: 'relative', width: cols * (cellSize + cellGap) + depth * 3, height: rows * (cellSize + cellGap) + depth * 3 }}>
                    {Array(depth).fill(0).map((_, d) => (
                        <div
                            key={d}
                            style={{
                                position: 'absolute',
                                top: d * 3,
                                left: (depth - d - 1) * 3,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: `${cellGap}px`,
                            }}
                        >
                            {Array(rows).fill(0).map((_, r) => (
                                <div key={r} style={{ display: 'flex', gap: `${cellGap}px` }}>
                                    {Array(cols).fill(0).map((_, c) => (
                                        <div
                                            key={c}
                                            style={{
                                                width: cellSize,
                                                height: cellSize,
                                                background: color,
                                                borderRadius: 1,
                                                opacity: 0.4 + (d * 0.2),
                                                border: `0.5px solid ${color}`,
                                            }}
                                        />
                                    ))}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
                <div style={{ fontSize: '7px', color: '#707085', marginTop: 2 }}>
                    [{shape[0]}×{shape[1]}×{shape[2]}]
                </div>
            </div>
        );
    }

    // 四维及以上: 显示多个3D块
    if (dims >= 4) {
        const batches = Math.min(shape[0], 3);
        const channels = Math.min(shape[1], 3);
        const h = Math.min(shape[2] || 4, 3);
        const w = Math.min(shape[3] || 4, 3);
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '4px' }}>
                    {Array(batches).fill(0).map((_, b) => (
                        <div key={b} style={{ position: 'relative', width: w * 5 + channels * 2, height: h * 5 + channels * 2 }}>
                            {Array(channels).fill(0).map((_, c) => (
                                <div
                                    key={c}
                                    style={{
                                        position: 'absolute',
                                        top: c * 2,
                                        left: (channels - c - 1) * 2,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '1px',
                                    }}
                                >
                                    {Array(h).fill(0).map((_, r) => (
                                        <div key={r} style={{ display: 'flex', gap: '1px' }}>
                                            {Array(w).fill(0).map((_, col) => (
                                                <div
                                                    key={col}
                                                    style={{
                                                        width: 4,
                                                        height: 4,
                                                        background: color,
                                                        borderRadius: 1,
                                                        opacity: 0.3 + (c * 0.25),
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
                <div style={{ fontSize: '7px', color: '#707085', marginTop: 2 }}>
                    [{shape.join('×')}]
                </div>
            </div>
        );
    }

    return null;
}

/**
 * 根据层类型推断输出形状
 */
function inferOutputShape(layerType, params) {
    // 卷积层
    if (layerType?.includes('Conv2d') || layerType?.includes('Conv2D')) {
        const outChannels = params?.out_channels || params?.filters || 64;
        return [outChannels, 'H', 'W']; // 使用符号表示动态维度
    }

    // 池化层
    if (layerType?.includes('Pool')) {
        if (layerType?.includes('Adaptive')) {
            const size = params?.output_size || [1, 1];
            return ['C', size[0] || 1, size[1] || 1];
        }
        return ['C', 'H/2', 'W/2'];
    }

    // 全连接层
    if (layerType?.includes('Linear') || layerType?.includes('Dense')) {
        const outFeatures = params?.out_features || params?.units || 128;
        return [outFeatures];
    }

    // BatchNorm
    if (layerType?.includes('BatchNorm') || layerType?.includes('Norm')) {
        const features = params?.num_features || 64;
        if (layerType?.includes('2d') || layerType?.includes('2D')) {
            return [features, 'H', 'W'];
        }
        return [features];
    }

    // LSTM/GRU
    if (layerType?.includes('LSTM') || layerType?.includes('GRU')) {
        const hiddenSize = params?.hidden_size || params?.units || 256;
        const bidirectional = params?.bidirectional ? 2 : 1;
        return ['seq', hiddenSize * bidirectional];
    }

    // Embedding
    if (layerType?.includes('Embedding')) {
        const embDim = params?.embedding_dim || params?.output_dim || 128;
        return ['seq', embDim];
    }

    // Flatten
    if (layerType?.includes('Flatten')) {
        return ['N'];
    }

    // Dropout/Activation - 保持形状不变
    if (layerType?.includes('Dropout') || layerType?.includes('ReLU') ||
        layerType?.includes('Sigmoid') || layerType?.includes('Tanh') ||
        layerType?.includes('Softmax') || layerType?.includes('GELU')) {
        return null; // 不显示，因为形状与输入相同
    }

    return null;
}

/**
 * 将推断的形状转换为数值用于可视化
 */
function shapeToNumbers(shape) {
    if (!shape) return null;
    return shape.map(dim => {
        if (typeof dim === 'number') return dim;
        // 符号维度使用默认值
        if (dim === 'H' || dim === 'H/2') return 4;
        if (dim === 'W' || dim === 'W/2') return 4;
        if (dim === 'C') return 3;
        if (dim === 'N') return 8;
        if (dim === 'seq') return 5;
        return 4;
    });
}

/**
 * 自定义节点组件
 */
function CustomNode({ data, selected }) {
    const formatParams = (params) => {
        if (!params || Object.keys(params).length === 0) return null;

        // 只显示关键参数
        const keyParams = ['in_channels', 'out_channels', 'kernel_size',
            'in_features', 'out_features', 'units', 'filters',
            'num_features', 'p', 'hidden_size', 'num_heads'];

        const filtered = Object.entries(params)
            .filter(([key]) => keyParams.includes(key))
            .slice(0, 3);

        if (filtered.length === 0) return null;

        return filtered.map(([key, value]) => {
            const displayValue = typeof value === 'object'
                ? JSON.stringify(value)
                : String(value);
            return `${key}: ${displayValue}`;
        }).join(', ');
    };

    const formatParamCount = (count) => {
        if (!count) return null;
        if (count >= 1000000) return `${(count / 1000000).toFixed(2)}M`;
        if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
        return count.toString();
    };

    // 推断输出形状
    const inferredShape = inferOutputShape(data.layerType, data.params);
    const visualShape = shapeToNumbers(inferredShape);

    return (
        <div
            style={{
                background: 'linear-gradient(135deg, #1a1a2e 0%, #252540 100%)',
                border: `2px solid ${selected ? data.color : 'rgba(255,255,255,0.1)'}`,
                borderRadius: '12px',
                padding: '12px 16px',
                minWidth: '180px',
                boxShadow: selected
                    ? `0 0 20px ${data.color}40`
                    : '0 4px 12px rgba(0,0,0,0.4)',
                transition: 'all 0.2s ease',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
            }}
        >
            <Handle
                type="target"
                position={Position.Top}
                style={{
                    background: data.color,
                    border: 'none',
                    width: 10,
                    height: 10,
                }}
            />

            {/* 左侧: 层信息 */}
            <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <div
                        style={{
                            width: '4px',
                            height: '24px',
                            borderRadius: '2px',
                            background: data.color,
                        }}
                    />
                    <div style={{ flex: 1 }}>
                        <div style={{
                            fontWeight: 600,
                            fontSize: '0.875rem',
                            color: '#f0f0f5',
                            marginBottom: '2px'
                        }}>
                            {data.label}
                        </div>
                        <div style={{
                            fontSize: '0.75rem',
                            color: data.color,
                            fontWeight: 500
                        }}>
                            {data.layerType}
                        </div>
                    </div>
                    {data.numParams > 0 && (
                        <div style={{
                            background: 'rgba(99, 102, 241, 0.2)',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '0.7rem',
                            color: '#818cf8',
                            fontFamily: "'JetBrains Mono', monospace",
                        }}>
                            {formatParamCount(data.numParams)}
                        </div>
                    )}
                </div>

                {formatParams(data.params) && (
                    <div style={{
                        fontSize: '0.7rem',
                        color: '#b0b0c0',
                        fontFamily: "'JetBrains Mono', monospace",
                        background: 'rgba(0,0,0,0.2)',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        marginTop: '4px',
                    }}>
                        {formatParams(data.params)}
                    </div>
                )}
            </div>

            {/* 右侧: 形状可视化 */}
            {visualShape && (
                <div style={{
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: '8px',
                    padding: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '60px',
                }}>
                    <TensorShapeVisualizer shape={visualShape} color={data.color} />
                </div>
            )}

            <Handle
                type="source"
                position={Position.Bottom}
                style={{
                    background: data.color,
                    border: 'none',
                    width: 10,
                    height: 10,
                }}
            />
        </div>
    );
}

// 节点类型映射
const nodeTypes = {
    custom: CustomNode,
};

/**
 * 网络架构图组件
 */
function NetworkGraph({ graphData, onNodeClick }) {
    // 使用 memo 避免不必要的重新计算
    const initialNodes = useMemo(() => {
        if (!graphData?.nodes) return [];
        return graphData.nodes.map(node => ({
            ...node,
            type: 'custom',
        }));
    }, [graphData]);

    const initialEdges = useMemo(() => {
        if (!graphData?.edges) return [];
        return graphData.edges;
    }, [graphData]);

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    // 当 graphData 变化时更新节点和边
    React.useEffect(() => {
        if (graphData?.nodes) {
            setNodes(graphData.nodes.map(node => ({
                ...node,
                type: 'custom',
            })));
        }
        if (graphData?.edges) {
            setEdges(graphData.edges);
        }
    }, [graphData, setNodes, setEdges]);

    // 空状态
    if (!graphData || !graphData.nodes || graphData.nodes.length === 0) {
        return (
            <div style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#707085',
                textAlign: 'center',
                padding: '48px',
            }}>
                <div style={{ fontSize: '4rem', marginBottom: '16px', opacity: 0.5 }}>🧠</div>
                <h3 style={{ color: '#b0b0c0', marginBottom: '8px' }}>尚无模型架构</h3>
                <p style={{ fontSize: '0.875rem' }}>
                    输入深度学习代码并点击"解析代码"按钮
                    <br />
                    支持 PyTorch 和 TensorFlow/Keras
                </p>
            </div>
        );
    }

    return (
        <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.3}
            maxZoom={2}
            defaultEdgeOptions={{
                animated: true,
                style: { stroke: '#6366f1', strokeWidth: 2 },
            }}
        >
            <Background
                color="#3b3b5a"
                gap={20}
                size={1}
                variant="dots"
            />
            <Controls
                style={{
                    background: '#1a1a2e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                }}
            />
            <MiniMap
                nodeColor={(node) => node.data?.color || '#6366f1'}
                maskColor="rgba(15, 15, 26, 0.8)"
                style={{
                    background: '#1a1a2e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                }}
            />
        </ReactFlow>
    );
}

export default NetworkGraph;

