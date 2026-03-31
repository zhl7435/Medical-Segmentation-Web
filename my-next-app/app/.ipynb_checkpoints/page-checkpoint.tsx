'use client';

import { useState, useCallback, useRef } from 'react';
import { ImageUpload } from './components/ImageUpload';
import { PredictionResults } from './components/PredictionResults';
import { ImageModal } from './components/ImageModal';
import { PredictionResult } from './types';

export default function PredictionPage() {
  const [results, setResults] = useState<PredictionResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<PredictionResult | null>(null);
  const pollingRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // 清理轮询
  const clearPolling = useCallback((id: string) => {
    const timer = pollingRefs.current.get(id);
    if (timer) {
      clearInterval(timer);
      pollingRefs.current.delete(id);
    }
  }, []);

  // 下载图片
  const handleDownload = useCallback((result: PredictionResult) => {
    if (!result.predictionPath) return;
    const link = document.createElement('a');
    link.href = result.predictionPath;
    link.download = `pred_${result.originalName}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  // 轮询检测预测结果
    const pollPredictionResult = useCallback((result: PredictionResult) => {
      const baseName = result.originalName.replace(/[\\/:*?"<>|]/g, '_');
      const nameWithoutExt = baseName.replace(/\.[^/.]+$/, '');

      // 根据实际命名规则：01_10059_leftImg8bit_pred.png
      const predictionPath = `/uploads/output/${nameWithoutExt}_pred.png`;

      let attempts = 0;
      const maxAttempts = 60;

      const checkResult = async () => {
        try {
          const response = await fetch(predictionPath, { 
            method: 'HEAD',
            cache: 'no-store'
          });

          if (response.ok) {
            setResults(prev => prev.map(r => 
              r.id === result.id 
                ? { ...r, status: 'completed', predictionPath } 
                : r
            ));
            clearPolling(result.id);
            return;
          }
        } catch (error) {
          // 文件不存在，继续等待
        }

        attempts++;
        if (attempts >= maxAttempts) {
          setResults(prev => prev.map(r => 
            r.id === result.id 
              ? { ...r, status: 'error', error: '预测超时，请检查脚本是否正常输出到 uploads/output/' } 
              : r
          ));
          clearPolling(result.id);
        }
      };

      checkResult();
      const timer = setInterval(checkResult, 2000);
      pollingRefs.current.set(result.id, timer);
    }, [clearPolling]);

  // 上传完成处理
  const handleUploadComplete = useCallback(async (files: File[], savedPaths: string[]) => {
    const newResults: PredictionResult[] = files.map((file, index) => ({
      id: `${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
      originalName: file.name,
      originalPath: savedPaths[index] || `uploads/images/${file.name.replace(/[\\/:*?"<>|]/g, '_')}`,
      predictionPath: null,
      status: 'predicting',
      timestamp: Date.now(),
      file,
    }));

    setResults(prev => [...newResults, ...prev]);
    newResults.forEach(pollPredictionResult);
  }, [pollPredictionResult]);

  // 重试
  const handleRetry = useCallback((id: string) => {
    const result = results.find(r => r.id === id);
    if (!result) return;
    
    setResults(prev => prev.map(r => 
      r.id === id ? { ...r, status: 'predicting', error: undefined } : r
    ));
    pollPredictionResult({ ...result, status: 'predicting' });
  }, [results, pollPredictionResult]);

  // 删除单个
  const handleRemove = useCallback((id: string) => {
    clearPolling(id);
    setResults(prev => prev.filter(r => r.id !== id));
  }, [clearPolling]);

  // 清空所有
  const handleClearAll = useCallback(() => {
    if (!confirm('确定要清空所有预测结果吗？')) return;
    pollingRefs.current.forEach((timer) => clearInterval(timer));
    pollingRefs.current.clear();
    setResults([]);
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">图像语义分割预测</h1>
          <p className="text-gray-500">上传图片，AI 将自动进行语义分割并生成预测结果</p>
        </div>

        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200">
          <ImageUpload
            maxSize={10}
            maxFiles={12}
            uploadPath="images"
            onUpload={handleUploadComplete}
            onError={(msg) => console.error('上传错误:', msg)}
          />
        </div>

        <PredictionResults
          results={results}
          onRemove={handleRemove}
          onClear={handleClearAll}
          onRetry={handleRetry}
          onDownload={handleDownload}
          onSelect={setSelectedResult}
        />

        <ImageModal
          result={selectedResult}
          onClose={() => setSelectedResult(null)}
          onDownload={handleDownload}
        />
      </div>
    </main>
  );
}