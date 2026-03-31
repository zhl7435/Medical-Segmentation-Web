// app/api/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, access, stat, readdir, rm } from 'fs/promises';
import { constants } from 'fs';
import path from 'path';

// 移除 exec 和 promisify（不再需要调用 shell）
// import { exec } from 'child_process';
// import { promisify } from 'util';
// const execAsync = promisify(exec);

// FastAPI 服务地址
const PREDICT_API_URL = process.env.PREDICT_API_URL || 'http://localhost:8000';

const UPLOAD_ROOT = process.env.UPLOAD_DIR || './public/uploads';

// 辅助函数：清空指定目录（保持不变）
async function clearDirectory(dirPath: string, label: string) {
  try {
    const files = await readdir(dirPath);
    await Promise.all(
      files.map(file => 
        rm(path.join(dirPath, file), { recursive: true, force: true })
      )
    );
    console.log(`[清空目录] ${label}: ${dirPath}, 删除了 ${files.length} 个文件/文件夹`);
    return files.length;
  } catch (error) {
    return 0;
  }
}

export async function POST(request: NextRequest) {
  let filePath: string | null = null;
  
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const customPath = formData.get('path') as string || 'default';
    const shouldClear = formData.get('clear') === 'true'; 

    if (!file) {
      return NextResponse.json({ error: '没有找到文件' }, { status: 400 });
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json({ error: '不支持的文件类型' }, { status: 400 });
    }

    const originalName = file.name.replace(/[\\/:*?"<>|]/g, '_');
    const targetDir = path.join(process.cwd(), UPLOAD_ROOT, customPath);
    const outputDir = path.join(process.cwd(), UPLOAD_ROOT, 'output');
    
    // 1. 确保目录存在
    await mkdir(targetDir, { recursive: true });
    await mkdir(outputDir, { recursive: true });
    
    // 2. 清空逻辑（保持不变）
    if (shouldClear) {
      await clearDirectory(targetDir, '上传目录');
      await clearDirectory(outputDir, '输出目录');
    } else {
      try {
        await rm(path.join(targetDir, originalName), { force: true });
        const predName = originalName.replace(/\.[^/.]+$/, '') + '_pred.png';
        await rm(path.join(outputDir, predName), { force: true });
      } catch (e) {
        // 忽略
      }
    }
    
    // 3. 写入文件
    const fullFilePath = path.join(targetDir, originalName);
    filePath = fullFilePath;
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(fullFilePath, buffer);

    await access(fullFilePath, constants.F_OK);
    const stats = await stat(fullFilePath);

    const relativePath = path.join(UPLOAD_ROOT, customPath, originalName).replace(/\\/g, '/');

    // ========== 4. 【关键修改】调用 FastAPI 替代 shell 脚本 ==========
    let predictData = null;
    let predictError = null;
    
    try {
      // 同步调用 FastAPI（等待预测完成，因为很快 ~200ms）
      const predictRes = await fetch(`${PREDICT_API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_path: fullFilePath,  // 传递绝对路径给 FastAPI
          save_output: true,
          output_name: originalName.replace(/\.[^/.]+$/, '') + '_pred.png'
        }),
      });

      if (!predictRes.ok) {
        throw new Error(`HTTP ${predictRes.status}: ${await predictRes.text()}`);
      }

      predictData = await predictRes.json();
      
      if (!predictData.success) {
        throw new Error(predictData.message);
      }
      
      console.log(`[预测成功] 文件: ${originalName}, 耗时: ${predictData.inference_time_ms}ms`);
      
    } catch (error) {
      predictError = error;
      console.error(`[预测失败] 文件: ${originalName}`, error);
    }
    // =====================================================================

    // 5. 返回响应（包含预测结果，如果有的话）
    return NextResponse.json({
      success: true,
      fileName: originalName,
      filePath: relativePath,
      size: stats.size,
      mimeType: file.type,
      folder: customPath,
      // 新增：预测相关信息
      prediction: predictData ? {
        outputPath: predictData.output_path,  // 绝对路径
        relativeOutputPath: path.join(UPLOAD_ROOT, 'output', path.basename(predictData.output_path)).replace(/\\/g, '/'),
        inferenceTimeMs: predictData.inference_time_ms,
        imageBase64: predictData.prediction_base64,  // 前端可直接显示
      } : null,
      predictionError: predictError ? (predictError instanceof Error ? predictError.message : String(predictError)) : null,
      message: predictData 
        ? `上传并预测成功，耗时 ${predictData.inference_time_ms}ms`
        : `上传成功，但预测失败: ${predictError instanceof Error ? predictError.message : String(predictError)}`,
    });

  } catch (error) {
    console.error('上传处理错误:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : '文件保存失败' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const maxDuration = 60; // 改为 60 秒足够，因为 FastAPI 很快（200ms），不需要 300 秒