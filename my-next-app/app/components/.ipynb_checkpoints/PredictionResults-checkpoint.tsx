'use client';

import { useState } from 'react';
import { CheckCircle, Trash2, ArrowLeftRight, Loader2, Image as ImageIcon, Download, X, RefreshCw, AlertCircle } from 'lucide-react';
import { PredictionResult } from '../types';
import { PredictionCard } from './PredictionCard';

interface PredictionResultsProps {
  results: PredictionResult[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onRetry: (id: string) => void;
  onDownload: (result: PredictionResult) => void;
  onSelect: (result: PredictionResult) => void;
}

export const PredictionResults = ({
  results,
  onRemove,
  onClear,
  onRetry,
  onDownload,
  onSelect,
}: PredictionResultsProps) => {
  const [viewMode, setViewMode] = useState<'grid' | 'compare'>('grid');

  if (results.length === 0) return null;

  const completedCount = results.filter(r => r.status === 'completed').length;
  const isPredicting = results.some(r => r.status === 'predicting');

  const getPreviewUrl = (file: File) => URL.createObjectURL(file);

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200">
      {/* 头部工具栏 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <CheckCircle className="text-green-500" size={24} />
            预测结果
            <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-1 rounded-full ml-2">
              {completedCount}/{results.length} 完成
              {isPredicting && (
                <span className="ml-2 text-blue-600 flex items-center gap-1 inline-flex">
                  <Loader2 size={12} className="animate-spin" />
                  处理中...
                </span>
              )}
            </span>
          </h2>
          <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
            <ArrowLeftRight size={14} />
            {viewMode === 'grid' ? '悬停查看原图对比，点击查看大图' : '左右对比查看原图与预测结果'}
          </p>
        </div>
        
        <div className="flex gap-3">
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              网格视图
            </button>
            <button
              onClick={() => setViewMode('compare')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                viewMode === 'compare' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              对比视图
            </button>
          </div>
          
          <button
            onClick={onClear}
            className="px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 
              rounded-lg transition-colors border border-red-200 flex items-center gap-2"
          >
            <Trash2 size={16} />
            清空
          </button>
        </div>
      </div>

      {/* 网格视图 */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((result) => (
            <PredictionCard
              key={result.id}
              result={result}
              onSelect={onSelect}
              onDownload={onDownload}
              onRemove={onRemove}
              onRetry={onRetry}
            />
          ))}
        </div>
      )}

      {/* 对比视图 */}
      {viewMode === 'compare' && (
        <div className="space-y-6">
          {results.map((result) => (
            <div key={result.id} className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
              <div className="p-3 bg-white border-b border-gray-200 flex justify-between items-center">
                <span className="font-medium text-gray-900 flex items-center gap-2">
                  <ImageIcon size={16} className="text-gray-400" />
                  {result.originalName}
                </span>
                <div className="flex gap-2">
                  {result.status === 'completed' && result.predictionPath && (
                    <button
                      onClick={() => onDownload(result)}
                      className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 
                        px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                    >
                      <Download size={12} />
                      下载
                    </button>
                  )}
                  <button
                    onClick={() => onRemove(result.id)}
                    className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 
                      px-2 py-1 rounded hover:bg-red-50 transition-colors"
                  >
                    <X size={12} />
                    删除
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200">
                {/* 原图 */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600 flex items-center gap-1">
                      <ImageIcon size={14} />
                      原始图片
                    </span>
                  </div>
                  <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                    <img 
                      src={result.originalPath} 
                      alt="原图"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getPreviewUrl(result.file);
                      }}
                    />
                  </div>
                </div>
                
                {/* 预测结果 */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600 flex items-center gap-1">
                      <CheckCircle size={14} />
                      预测结果
                    </span>
                    {result.status === 'predicting' && (
                      <span className="text-xs text-blue-600 flex items-center gap-1">
                        <Loader2 size={12} className="animate-spin" />
                        AI分析中...
                      </span>
                    )}
                    {result.status === 'error' && (
                      <button 
                        onClick={() => onRetry(result.id)}
                        className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1"
                      >
                        <RefreshCw size={12} /> 重试
                      </button>
                    )}
                  </div>
                  <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                    {result.status === 'predicting' ? (
                      <div className="flex flex-col items-center text-gray-400">
                        <Loader2 className="animate-spin mb-2" size={32} />
                        <span className="text-sm">等待预测结果...</span>
                      </div>
                    ) : result.status === 'error' ? (
                      <div className="flex flex-col items-center text-red-400 p-4 text-center">
                        <AlertCircle size={32} className="mb-2" />
                        <span className="text-sm">{result.error}</span>
                      </div>
                    ) : result.predictionPath ? (
                      <img 
                        src={result.predictionPath} 
                        alt="预测结果"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-gray-400">暂无结果</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};