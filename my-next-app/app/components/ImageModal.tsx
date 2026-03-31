'use client';

import { X, Download, Image as ImageIcon, CheckCircle } from 'lucide-react';
import { PredictionResult } from '../types';

interface ImageModalProps {
  result: PredictionResult | null;
  onClose: () => void;
  onDownload: (result: PredictionResult) => void;
}

export const ImageModal = ({ result, onClose, onDownload }: ImageModalProps) => {
  if (!result) return null;

  const getPreviewUrl = (file: File) => URL.createObjectURL(file);

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/80 hover:text-white p-2 hover:bg-white/10 rounded-full transition-colors"
      >
        <X size={32} />
      </button>
      
      <div 
        className="max-w-6xl w-full max-h-[90vh] overflow-auto bg-white rounded-xl p-4 md:p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <ImageIcon size={16} />
              原始图片: {result.originalName}
            </h3>
            <div className="bg-gray-100 rounded-lg overflow-hidden">
              <img 
                src={result.originalPath} 
                alt="原图"
                className="w-full max-h-[70vh] object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getPreviewUrl(result.file);
                }}
              />
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-gray-600 flex items-center gap-2">
              <CheckCircle size={16} className="text-green-500" />
              预测结果
            </h3>
            <div className="bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center min-h-[200px]">
              {result.predictionPath ? (
                <img 
                  src={result.predictionPath} 
                  alt="预测结果"
                  className="w-full max-h-[70vh] object-contain"
                />
              ) : (
                <div className="text-gray-400">预测结果未就绪</div>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-4 flex justify-end gap-3">
          {result.predictionPath && (
            <button
              onClick={() => onDownload(result)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 
                transition-colors flex items-center gap-2"
            >
              <Download size={18} />
              下载预测结果
            </button>
          )}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};