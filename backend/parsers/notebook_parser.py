"""
Jupyter Notebook 解析器
解析 .ipynb 文件并提取代码单元格
"""

import json
from typing import List, Optional
from .base_parser import BaseParser, ModelInfo
from .pytorch_parser import PyTorchParser
from .tensorflow_parser import TensorFlowParser


class NotebookParser(BaseParser):
    """Jupyter Notebook 解析器"""
    
    def __init__(self):
        super().__init__()
        self.pytorch_parser = PyTorchParser()
        self.tensorflow_parser = TensorFlowParser()
    
    def detect_framework(self, code: str) -> bool:
        """Notebook 解析器不直接检测框架"""
        return False
    
    def parse(self, code: str) -> List[ModelInfo]:
        """
        解析 Notebook JSON 字符串
        
        Args:
            code: Notebook JSON 内容
            
        Returns:
            解析出的模型信息列表
        """
        try:
            notebook = json.loads(code)
        except json.JSONDecodeError as e:
            self.errors.append(f"Invalid notebook JSON: {e}")
            return []
        
        # 提取所有代码单元格
        code_cells = self._extract_code_cells(notebook)
        
        if not code_cells:
            self.errors.append("No code cells found in notebook")
            return []
        
        # 合并所有代码
        combined_code = "\n\n".join(code_cells)
        
        # 检测框架并解析
        models = []
        
        if self.pytorch_parser.detect_framework(combined_code):
            pytorch_models = self.pytorch_parser.parse(combined_code)
            models.extend(pytorch_models)
            self.errors.extend(self.pytorch_parser.errors)
        
        if self.tensorflow_parser.detect_framework(combined_code):
            tf_models = self.tensorflow_parser.parse(combined_code)
            models.extend(tf_models)
            self.errors.extend(self.tensorflow_parser.errors)
        
        return models
    
    def parse_file(self, filepath: str) -> List[ModelInfo]:
        """
        解析 Notebook 文件
        
        Args:
            filepath: .ipynb 文件路径
            
        Returns:
            解析出的模型信息列表
        """
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                content = f.read()
            return self.parse(content)
        except Exception as e:
            self.errors.append(f"Failed to read notebook file: {e}")
            return []
    
    def _extract_code_cells(self, notebook: dict) -> List[str]:
        """
        从 Notebook 中提取代码单元格
        
        Args:
            notebook: 解析后的 Notebook 字典
            
        Returns:
            代码字符串列表
        """
        code_cells = []
        
        # 获取 Notebook 版本
        nbformat = notebook.get('nbformat', 4)
        
        cells = notebook.get('cells', [])
        
        for cell in cells:
            if cell.get('cell_type') == 'code':
                source = cell.get('source', [])
                
                # source 可能是字符串或字符串列表
                if isinstance(source, list):
                    code = ''.join(source)
                else:
                    code = source
                
                # 过滤掉魔法命令和空单元格
                code = self._filter_magic_commands(code)
                
                if code.strip():
                    code_cells.append(code)
        
        return code_cells
    
    def _filter_magic_commands(self, code: str) -> str:
        """
        过滤 Jupyter 魔法命令
        
        Args:
            code: 原始代码
            
        Returns:
            过滤后的代码
        """
        lines = code.split('\n')
        filtered_lines = []
        
        for line in lines:
            stripped = line.strip()
            # 跳过魔法命令
            if stripped.startswith('%') or stripped.startswith('!'):
                continue
            filtered_lines.append(line)
        
        return '\n'.join(filtered_lines)
    
    def get_cell_outputs(self, notebook: dict) -> List[dict]:
        """
        提取单元格输出（用于训练曲线可视化）
        
        Args:
            notebook: 解析后的 Notebook 字典
            
        Returns:
            输出信息列表
        """
        outputs = []
        
        cells = notebook.get('cells', [])
        
        for i, cell in enumerate(cells):
            if cell.get('cell_type') == 'code':
                cell_outputs = cell.get('outputs', [])
                
                for output in cell_outputs:
                    output_type = output.get('output_type')
                    
                    if output_type == 'stream':
                        # 标准输出
                        text = output.get('text', [])
                        if isinstance(text, list):
                            text = ''.join(text)
                        outputs.append({
                            'cell_index': i,
                            'type': 'text',
                            'content': text
                        })
                    
                    elif output_type == 'execute_result' or output_type == 'display_data':
                        # 执行结果或显示数据
                        data = output.get('data', {})
                        
                        # 检查是否包含图像
                        if 'image/png' in data:
                            outputs.append({
                                'cell_index': i,
                                'type': 'image',
                                'content': data['image/png']
                            })
                        elif 'text/plain' in data:
                            text = data['text/plain']
                            if isinstance(text, list):
                                text = ''.join(text)
                            outputs.append({
                                'cell_index': i,
                                'type': 'text',
                                'content': text
                            })
        
        return outputs
    
    def extract_training_logs(self, notebook: dict) -> Optional[dict]:
        """
        从 Notebook 输出中提取训练日志
        
        Args:
            notebook: 解析后的 Notebook 字典
            
        Returns:
            训练日志字典，包含 epochs, loss, accuracy 等
        """
        import re
        
        outputs = self.get_cell_outputs(notebook)
        
        epochs = []
        losses = []
        accuracies = []
        val_losses = []
        val_accuracies = []
        
        # 匹配常见的训练输出格式
        # Keras: Epoch 1/100 - loss: 0.5 - accuracy: 0.8
        keras_pattern = r'Epoch\s+(\d+)/\d+.*?loss:\s*([\d.]+).*?(?:accuracy|acc):\s*([\d.]+)'
        # PyTorch: Epoch [1/100], Loss: 0.5, Acc: 0.8
        pytorch_pattern = r'Epoch\s*\[?(\d+)[/\]].*?[Ll]oss:\s*([\d.]+).*?[Aa]cc(?:uracy)?:\s*([\d.]+)'
        
        for output in outputs:
            if output['type'] == 'text':
                text = output['content']
                
                # 尝试 Keras 格式
                matches = re.findall(keras_pattern, text)
                for match in matches:
                    epochs.append(int(match[0]))
                    losses.append(float(match[1]))
                    accuracies.append(float(match[2]))
                
                # 尝试 PyTorch 格式
                if not matches:
                    matches = re.findall(pytorch_pattern, text)
                    for match in matches:
                        epochs.append(int(match[0]))
                        losses.append(float(match[1]))
                        accuracies.append(float(match[2]))
        
        if epochs:
            return {
                'epochs': epochs,
                'loss': losses,
                'accuracy': accuracies,
                'val_loss': val_losses if val_losses else None,
                'val_accuracy': val_accuracies if val_accuracies else None
            }
        
        return None
