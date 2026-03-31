'use client';

import React, { useCallback, useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, AlertCircle, CheckCircle, Loader2, Move } from 'lucide-react';

interface ImageFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
  dimensions?: { width: number; height: number };
  savedPath?: string;
}

interface ImageUploadProps {
  maxSize?: number; // MB，默认 5MB
  maxFiles?: number; // 默认 9 张
  minDimensions?: { width: number; height: number };
  uploadPath?: string;
  onUpload?: (files: File[], savedPaths: string[]) => Promise<void>;
  onChange?: (files: ImageFile[]) => void;
  onError?: (message: string) => void; // 新增：错误回调，替代 alert
  className?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  maxSize = 5,
  maxFiles = 9,
  minDimensions,
  uploadPath = 'uploads',
  onUpload,
  onChange,
  onError,
  className = '',
}) => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onChange?.(images);
  }, [images, onChange]);

  useEffect(() => {
    return () => {
      images.forEach(img => {
        if (img.preview) URL.revokeObjectURL(img.preview);
      });
    };
  }, []);

  const generateId = () => Math.random().toString(36).substring(2, 9);

  const getImageDimensions = (file: File): Promise<{ width: number; height: number }> => {
    return new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });
  };

  const validateImage = async (file: File): Promise<string | null> => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      return '仅支持 JPG、PNG、WebP、GIF 格式';
    }

    if (file.size > maxSize * 1024 * 1024) {
      return `图片大小超过 ${maxSize}MB 限制`;
    }

    if (minDimensions) {
      const dims = await getImageDimensions(file);
      if (dims.width < minDimensions.width || dims.height < minDimensions.height) {
        return `图片尺寸需至少 ${minDimensions.width}x${minDimensions.height}px`;
      }
    }

    return null;
  };

  const addImages = useCallback(async (newFiles: FileList | null) => {
    if (!newFiles) return;

    const filesArray = Array.from(newFiles);
    
    if (images.length + filesArray.length > maxFiles) {
      const errorMsg = `最多只能上传 ${maxFiles} 张图片`;
      setUploadError(errorMsg);
      onError?.(errorMsg);
      // 3秒后自动清除错误
      setTimeout(() => setUploadError(null), 3000);
      return;
    }

    const newImages: ImageFile[] = [];
    
    for (const file of filesArray) {
      const error = await validateImage(file);
      const dimensions = !error ? await getImageDimensions(file) : undefined;
      
      newImages.push({
        id: generateId(),
        file,
        preview: URL.createObjectURL(file),
        progress: 0,
        status: 'pending',
        error: error || undefined,
        dimensions,
      });
    }

    setImages(prev => [...prev, ...newImages]);
  }, [images.length, maxFiles, maxSize, minDimensions, onError]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addImages(e.dataTransfer.files);
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const img = prev.find(p => p.id === id);
      if (img?.preview) URL.revokeObjectURL(img.preview);
      return prev.filter(p => p.id !== id);
    });
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverItem = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    
    setImages(prev => {
      const draggedIndex = prev.findIndex(p => p.id === draggedId);
      const targetIndex = prev.findIndex(p => p.id === targetId);
      
      const newImages = [...prev];
      const [removed] = newImages.splice(draggedIndex, 1);
      newImages.splice(targetIndex, 0, removed);
      
      return newImages;
    });
  };

// ImageUpload.tsx
const uploadImage = async (image: ImageFile, index: number = 0): Promise<string | null> => {
  const formData = new FormData();
  formData.append('file', image.file);
  formData.append('path', uploadPath);
  
  // 【关键】第一张图时清空旧数据（index === 0 表示这是批量中的第一张）
  if (index === 0) {
    formData.append('clear', 'true');
  }

  try {
    const response = await fetch('/api', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`上传失败: ${response.statusText}`);
    }

    const data = await response.json();
    return data.filePath;
  } catch (error) {
    console.error('上传错误:', error);
    return null;
  }
};

    const handleUploadAll = async () => {
      const pendingImages = images.filter(img => img.status === 'pending' && !img.error);

      if (pendingImages.length === 0) return;

      const savedPaths: string[] = [];

      // 【关键】使用 index 参数，让第一张图触发清空
      for (let i = 0; i < pendingImages.length; i++) {
        const image = pendingImages[i];

        setImages(prev => prev.map(img => 
          img.id === image.id ? { ...img, status: 'uploading', progress: 0 } : img
        ));

        // 模拟进度条动画
        const progressInterval = setInterval(() => {
          setImages(prev => prev.map(img => {
            if (img.id === image.id && img.progress < 90) {
              return { ...img, progress: img.progress + 10 };
            }
            return img;
          }));
        }, 100);

        try {
          // 传递 index i，第一张图 i=0 会触发清空
          const savedPath = await uploadImage(image, i);
          clearInterval(progressInterval);

          if (savedPath) {
            savedPaths.push(savedPath);
            setImages(prev => prev.map(img => 
              img.id === image.id 
                ? { ...img, status: 'completed', progress: 100, savedPath } 
                : img
            ));
          } else {
            throw new Error('保存失败');
          }
        } catch (error) {
          clearInterval(progressInterval);
          setImages(prev => prev.map(img => 
            img.id === image.id 
              ? { ...img, status: 'error', error: '上传失败，请重试', progress: 0 } 
              : img
          ));
        }
      }

      if (onUpload && savedPaths.length > 0) {
        await onUpload(
          pendingImages.map(img => img.file), 
          savedPaths
        );
      }
    };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const canUpload = images.some(img => img.status === 'pending' && !img.error);
  const isUploading = images.some(img => img.status === 'uploading');
  const hasErrors = images.some(img => img.status === 'error');

  return (
    <div className={`w-full ${className}`}>
      {/* 错误提示条（替代 alert） */}
      {uploadError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm animate-in slide-in-from-top-2">
          <AlertCircle size={16} />
          <span>{uploadError}</span>
          <button 
            onClick={() => setUploadError(null)}
            className="ml-auto hover:text-red-900"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 上传区域 */}
      {images.length < maxFiles && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer
            transition-all duration-300 ease-out
            ${isDragging 
              ? 'border-blue-500 bg-blue-50/80 scale-[1.02] shadow-lg shadow-blue-100' 
              : 'border-gray-300 hover:border-gray-400 bg-white hover:shadow-md'
            }
          `}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => addImages(e.target.files)}
            className="hidden"
          />
          
          <div className="flex flex-col items-center gap-4">
            <div className={`
              p-4 rounded-full transition-all duration-300
              ${isDragging ? 'bg-blue-100 text-blue-600 scale-110' : 'bg-gray-100 text-gray-600'}
            `}>
              <Upload size={40} strokeWidth={1.5} />
            </div>
            
            <div>
              <p className="text-lg font-semibold text-gray-900">
                {isDragging ? '松开以上传图片' : '点击或拖拽上传图片'}
              </p>
              <p className="text-sm text-gray-500 mt-2 space-x-2">
                <span>支持 JPG、PNG、WebP、GIF</span>
                <span className="text-gray-300">|</span>
                <span>单张不超过 {maxSize}MB</span>
                <span className="text-gray-300">|</span>
                <span>最多 {maxFiles} 张</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 图片预览网格 */}
      {images.length > 0 && (
        <div className="mt-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {images.map((image, index) => (
              <div
                key={image.id}
                draggable={!isUploading}
                onDragStart={(e) => handleDragStart(e, image.id)}
                onDragOver={(e) => handleDragOverItem(e, image.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`
                  relative group aspect-square rounded-xl overflow-hidden border-2 
                  transition-all duration-200 cursor-move
                  ${image.status === 'error' ? 'border-red-300' : 'border-gray-200'}
                  ${draggedId === image.id ? 'opacity-50 scale-95' : 'hover:border-blue-400 hover:shadow-lg'}
                  ${image.status === 'completed' ? 'ring-2 ring-green-500 ring-offset-2' : ''}
                `}
              >
                <img
                  src={image.preview}
                  alt={image.file.name}
                  className="w-full h-full object-cover"
                  draggable={false}
                />

                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200">
                  <div className="absolute top-2 left-2 w-6 h-6 bg-black/50 text-white text-xs font-bold rounded-full flex items-center justify-center">
                    {index + 1}
                  </div>

                  {image.status !== 'uploading' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        removeImage(image.id);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className="absolute top-2 right-2 z-20 p-1.5 bg-red-500 text-white rounded-full 
                        opacity-80 hover:opacity-100 hover:scale-110 transition-all shadow-lg
                        cursor-pointer pointer-events-auto"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                  )}

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Move size={24} className="text-white drop-shadow-lg" />
                  </div>

                  {image.status === 'completed' && (
                    <div className="absolute bottom-2 right-2 p-1 bg-green-500 text-white rounded-full">
                      <CheckCircle size={14} />
                    </div>
                  )}
                  {image.status === 'error' && (
                    <div className="absolute bottom-2 right-2 p-1 bg-red-500 text-white rounded-full" title={image.error}>
                      <AlertCircle size={14} />
                    </div>
                  )}
                </div>

                {image.status === 'uploading' && (
                  <div className="absolute inset-x-0 bottom-0 bg-black/50 p-2">
                    <div className="w-full bg-white/30 rounded-full h-1.5">
                      <div 
                        className="bg-white h-full rounded-full transition-all duration-200"
                        style={{ width: `${image.progress}%` }}
                      />
                    </div>
                    <p className="text-white text-xs mt-1 text-center">{image.progress}%</p>
                  </div>
                )}

                {image.status === 'error' && (
                  <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center p-2">
                    <p className="text-red-700 text-xs text-center font-medium bg-white/90 p-2 rounded-lg">
                      {image.error}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 底部操作栏 - 已移除"已保存到服务器"提示 */}
          <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-gray-50 rounded-xl">
            <div className="text-sm text-gray-600 space-y-1">
              <p>
                共 <span className="font-semibold text-gray-900">{images.length}</span> 张图片
              </p>
              <p className="text-xs text-gray-400">
                拖拽图片可调整顺序 · 总大小: {formatSize(images.reduce((acc, img) => acc + img.file.size, 0))}
                {hasErrors && <span className="text-red-500 ml-2">存在上传失败的图片</span>}
              </p>
            </div>

            <div className="flex gap-3 w-full sm:w-auto">
              <button
                onClick={() => {
                  images.forEach(img => URL.revokeObjectURL(img.preview));
                  setImages([]);
                }}
                disabled={isUploading}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-200 
                  rounded-lg transition-colors disabled:opacity-50"
              >
                清空
              </button>
              
              <button
                onClick={handleUploadAll}
                disabled={!canUpload || isUploading}
                className={`
                  flex-1 sm:flex-initial px-6 py-2 rounded-lg font-medium text-sm transition-all
                  ${canUpload && !isUploading
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }
                `}
              >
                {isUploading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    保存中...
                  </span>
                ) : (
                  `开始处理 (${images.filter(img => img.status === 'pending' && !img.error).length})`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};