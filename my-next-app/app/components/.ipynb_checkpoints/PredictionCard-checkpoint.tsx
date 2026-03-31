'use client';

import { Loader2, CheckCircle, AlertCircle, X, Download, RefreshCw, Eye } from 'lucide-react';
import { PredictionResult } from '../types';

interface PredictionCardProps {
  result: PredictionResult;
  onSelect: (result: PredictionResult) => void;
  onDownload: (result: PredictionResult) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
}

export const PredictionCard = ({
  result,
  onSelect,
  onDownload,
  onRemove,
  onRetry,
}: PredictionCardProps) => {
  const getPreviewUrl = (file: File) => URL.createObjectURL(file);

  if (result.status === 'error') {
    return (
      <div className="aspect-[4/3] flex flex-col items-center justify-center p-4 bg-red-50 border border-red-100 rounded-xl">
        <AlertCircle className="text-red-500 mb-2" size={32} />
        <p className="text-sm text-red-600 text-center mb-2 line-clamp-2">{result.error}</p>
        <button 
          onClick={() => onRetry(result.id)}
          className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 
            px-3 py-1.5 bg-white rounded-full border border-red-200 hover:bg-red-50 transition-colors"
        >
          <RefreshCw size={12} /> 重试
        </button>
        <p className="text-xs text-red-400 mt-2 text-center truncate w-full px-4">
          {result.originalName}
        </p>
      </div>
    );
  }

  if (result.status === 'predicting') {
    return (
      <div className="aspect-[4/3] flex flex-col items-center justify-center p-4 bg-blue-50 rounded-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-blue-100/50 animate-pulse" />
        <Loader2 className="animate-spin text-blue-500 mb-2 relative z-10" size={32} />
        <p className="text-sm text-blue-600 relative z-10 font-medium">AI 正在分析...</p>
        <p className="text-xs text-blue-400 mt-1 text-center truncate w-full px-4 relative z-10">
          {result.originalName}
        </p>
      </div>
    );
  }

  return (
    <div className="group border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-all bg-gray-50">
      <div 
        className="relative aspect-[4/3] bg-gray-100 overflow-hidden cursor-pointer"
        onClick={() => onSelect(result)}
      >
        {/* 原图（悬停显示） */}
        <img 
          src={result.originalPath} 
          alt="原图"
          className="absolute inset-0 w-full h-full object-contain opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-black/5"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getPreviewUrl(result.file);
          }}
        />
        {/* 预测结果（默认显示） */}
        {result.predictionPath && (
          <img 
            src={result.predictionPath} 
            alt="预测结果"
            className="absolute inset-0 w-full h-full object-contain"
          />
        )}
        
        {/* 悬浮提示 */}
        <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded 
          opacity-0 group-hover:opacity-100 transition-opacity z-20">
          悬停查看原图
        </div>
        
        {/* 操作按钮 */}
        <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect(result);
            }}
            className="p-2 bg-white/90 hover:bg-white text-gray-700 rounded-lg shadow-lg transition-all hover:scale-105"
            title="放大查看"
          >
            <Eye size={16} />
          </button>
          {result.predictionPath && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDownload(result);
              }}
              className="p-2 bg-white/90 hover:bg-white text-gray-700 rounded-lg shadow-lg transition-all hover:scale-105"
              title="下载结果"
            >
              <Download size={16} />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(result.id);
            }}
            className="p-2 bg-white/90 hover:bg-white text-red-600 rounded-lg shadow-lg transition-all hover:scale-105"
            title="删除"
          >
            <X size={16} />
          </button>
        </div>
      </div>
      
      <div className="p-3 bg-white border-t border-gray-200">
        <p className="text-sm font-medium text-gray-900 truncate" title={result.originalName}>
          {result.originalName}
        </p>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
            <CheckCircle size={12} />
            预测完成
          </span>
          <span className="text-xs text-gray-400">
            {new Date(result.timestamp).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  );
};