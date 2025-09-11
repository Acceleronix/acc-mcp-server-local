#!/bin/bash

# DXT packaging script for Acceleronix IoT MCP Server
# Based on DXT-Guide.md guidelines

set -e  # Stop on error

echo "=== Acceleronix IoT MCP Server DXT Builder ==="

# Configuration
PACKAGE_NAME=$(node -p "require('./package.json').name")
VERSION=$(node -p "require('./package.json').version")
DXT_FILE="${PACKAGE_NAME}-v${VERSION}.dxt"

echo "Package: ${PACKAGE_NAME}"
echo "Version: ${VERSION}"
echo "Output: ${DXT_FILE}"
echo

# Clean up old files
echo "🧹 Cleaning up old DXT files..."
rm -f *.dxt
echo "✅ Cleanup completed"
echo

# 检查必需文件
echo "🔍 Checking required files..."
required_files=("manifest.json" "package.json" "../dist/local-index.js" "icon.png")
for file in "${required_files[@]}"; do
  if [ ! -f "$file" ]; then
    echo "❌ Error: Required file missing: $file"
    exit 1
  fi
  echo "✅ Found: $file"
done
echo

# 构建项目（确保 dist/ 是最新的）
echo "🔨 Building project..."
if [ -f "tsconfig.json" ]; then
  npm run build
  echo "✅ Build completed"
else
  echo "ℹ️  No TypeScript config found, skipping build"
fi
echo

# 验证 dist/ 目录内容
echo "📋 Validating dist/ directory..."
if [ ! -d "../dist" ]; then
  echo "❌ Error: ../dist/ directory not found. Run 'npm run build' first."
  exit 1
fi

if [ ! -f "../dist/local-index.js" ]; then
  echo "❌ Error: ../dist/local-index.js not found."
  exit 1
fi

echo "✅ dist/ directory validated"
echo

# 检查依赖
echo "📦 Checking node_modules..."
if [ ! -d "../node_modules" ]; then
  echo "⚠️  node_modules not found, installing dependencies..."
  cd .. && npm install --production && cd dxt-release
fi
echo "✅ Dependencies ready"
echo

# 创建 DXT 包
echo "📦 Creating DXT package: ${DXT_FILE}"

# 使用 .dxtignore 文件排除不需要的文件
if [ -f ".dxtignore" ]; then
  echo "📄 Using .dxtignore exclusions"
  # 先添加当前目录内容，然后添加根目录的 node_modules 和 dist
  zip -r "${DXT_FILE}" . -x@.dxtignore
  cd .. && zip -ur "dxt-release/${DXT_FILE}" node_modules dist && cd dxt-release
else
  # 如果没有 .dxtignore，手动排除常见的不需要文件
  echo "📄 Using default exclusions (no .dxtignore found)"
  zip -r "${DXT_FILE}" . \
    -x "src/*" \
    -x "*.log" \
    -x ".git/*" \
    -x ".DS_Store" \
    -x ".vscode/*" \
    -x "build.sh" \
    -x "DXT-Guide.md" \
    -x "tsconfig.json" \
    -x "*.dxt"
  cd .. && zip -ur "dxt-release/${DXT_FILE}" node_modules dist && cd dxt-release
fi

echo "✅ DXT package created successfully!"
echo

# 显示结果信息
if [ -f "${DXT_FILE}" ]; then
  file_size=$(du -h "${DXT_FILE}" | cut -f1)
  echo "📊 Package Information:"
  echo "   File: ${DXT_FILE}"
  echo "   Size: ${file_size}"
  echo
  
  # 显示包内容概览
  echo "📋 Package Contents:"
  unzip -l "${DXT_FILE}" | head -20
  echo
  
  echo "🎉 DXT package ready for Claude Desktop installation!"
  echo
  echo "📱 Installation Instructions:"
  echo "   1. Open Claude Desktop"
  echo "   2. Go to Settings → Extensions"
  echo "   3. Click 'Install Extension'"
  echo "   4. Select: ${DXT_FILE}"
  echo "   5. Configure your API credentials:"
  echo "      - Base URL: https://iot-api.acceleronix.io"
  echo "      - Access Key: [your-access-key]"
  echo "      - Access Secret: [your-access-secret]"
  echo
  echo "✨ Installation complete! Enjoy using Acceleronix IoT MCP Server in Claude Desktop."
else
  echo "❌ Error: Failed to create DXT package"
  exit 1
fi