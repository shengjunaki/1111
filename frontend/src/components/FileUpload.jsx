import React, { useCallback, useState, useRef } from 'react';

/**
 * 文件上传组件
 * 支持拖拽和点击上传
 */
function FileUpload({ onFileSelect }) {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    // 处理拖拽进入
    const handleDragEnter = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    // 处理拖拽离开
    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    // 处理拖拽悬停
    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    // 处理文件放置
    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidFile(file)) {
                onFileSelect(file);
            } else {
                alert('请上传 .py 或 .ipynb 文件');
            }
        }
    }, [onFileSelect]);

    // 处理点击上传
    const handleClick = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    // 处理文件选择
    const handleFileChange = useCallback((e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidFile(file)) {
                onFileSelect(file);
            } else {
                alert('请上传 .py 或 .ipynb 文件');
            }
        }
        // 重置 input 以允许选择相同文件
        e.target.value = '';
    }, [onFileSelect]);

    // 验证文件类型
    const isValidFile = (file) => {
        const validExtensions = ['.py', '.ipynb'];
        const fileName = file.name.toLowerCase();
        return validExtensions.some(ext => fileName.endsWith(ext));
    };

    return (
        <>
            <button
                className={`btn btn-secondary ${isDragging ? 'dragging' : ''}`}
                onClick={handleClick}
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{
                    borderStyle: isDragging ? 'dashed' : 'solid',
                    borderColor: isDragging ? '#6366f1' : undefined,
                    background: isDragging ? 'rgba(99, 102, 241, 0.1)' : undefined,
                }}
            >
                📁 上传文件
            </button>
            <input
                ref={fileInputRef}
                type="file"
                accept=".py,.ipynb"
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />
        </>
    );
}

/**
 * 拖拽上传区域组件（用于更大的上传区域）
 */
export function FileUploadZone({ onFileSelect }) {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const handleDragEnter = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidFile(file)) {
                onFileSelect(file);
            } else {
                alert('请上传 .py 或 .ipynb 文件');
            }
        }
    }, [onFileSelect]);

    const handleClick = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    const handleFileChange = useCallback((e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidFile(file)) {
                onFileSelect(file);
            } else {
                alert('请上传 .py 或 .ipynb 文件');
            }
        }
        e.target.value = '';
    }, [onFileSelect]);

    const isValidFile = (file) => {
        const validExtensions = ['.py', '.ipynb'];
        const fileName = file.name.toLowerCase();
        return validExtensions.some(ext => fileName.endsWith(ext));
    };

    return (
        <div
            className={`file-upload ${isDragging ? 'dragging' : ''}`}
            onClick={handleClick}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            <div className="file-upload-icon">📄</div>
            <p className="file-upload-text">
                拖拽文件到这里，或 <strong>点击上传</strong>
            </p>
            <p style={{ fontSize: '0.75rem', color: '#707085', marginTop: '8px' }}>
                支持 .py 和 .ipynb 文件
            </p>
            <input
                ref={fileInputRef}
                type="file"
                accept=".py,.ipynb"
                onChange={handleFileChange}
                style={{ display: 'none' }}
            />
        </div>
    );
}

export default FileUpload;
