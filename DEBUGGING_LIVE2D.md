# Live2D调试指南

## 已修复的问题 ✅

### 1. 语音重复播放问题
- **问题**: 每次播放都会创建新的MediaElementSource导致错误
- **解决**: 使用全局Map管理AudioContext，避免重复创建
- **效果**: 现在可以正常重复播放语音

### 2. 音频分析系统优化
- **改进**: 更好的资源管理和错误处理
- **调试**: 添加详细的日志输出
- **性能**: 优化分析循环，减少CPU使用

## 当前调试输出 🔍

现在当你播放语音时，控制台会显示：

### 音频分析日志
```
Audio play event, starting analysis
Created new AudioContext setup for audio element  (首次播放)
Audio analysis - Volume: 0.123 Frequency: 1250.5  (随机采样)
```

### Live2D数据传递日志
```
📊 handleAudioData - volume: 0.123 frequency: 1250.5
🎭 Calling Live2D setLipSync with volume: 0.123
```

### Live2D API分析日志
```
=== Live2D Instance Analysis ===
Instance: [Object object]
All available properties and methods:
  model: object
  ★ IMPORTANT: model = [Live2D Model]
  setParameterValue: function()
  ★ IMPORTANT: setParameterValue = function

=== API调用结果 ===
✅ Success with instance.setParameterValue
或
❌ Failed with instance.setParameterValue: [错误信息]
```

## 检查步骤 📋

### 第一步：验证音频分析
1. 播放语音
2. 检查是否看到 `Audio play event, starting analysis`
3. 检查是否有音量数据 `Audio analysis - Volume: X.XXX`

**如果没有音量数据** → 音频分析有问题，检查浏览器权限

### 第二步：验证数据传递
1. 检查是否看到 `📊 handleAudioData` 日志
2. 检查是否看到 `🎭 Calling Live2D setLipSync` 日志

**如果没有这些日志** → 数据传递链断了

### 第三步：验证Live2D API
1. 检查 `=== Live2D Instance Analysis ===` 部分
2. 查看哪些API调用成功了 `✅ Success with`
3. 查看哪些失败了 `❌ Failed with`

**如果所有API都失败** → 需要检查模型参数名

## 常见问题分析 🔧

### 问题1：没有音量数据
**可能原因**:
- 浏览器阻止了音频上下文
- 音频文件格式问题
- 权限问题

**解决方案**:
- 确保用户已交互过页面
- 检查音频文件是否正常播放
- 尝试刷新页面

### 问题2：Live2D API调用失败
**可能原因**:
- react-live2d库版本不兼容
- Live2D模型参数名不匹配
- 实例获取方式不正确

**解决方案**:
- 查看控制台中的 `★ IMPORTANT` 标记的属性
- 根据实际API调整参数名
- 尝试不同的实例访问路径

### 问题3：模型参数名不匹配
不同的Live2D模型可能使用不同的参数名：

**常见的嘴巴参数名**:
- `ParamMouthOpenY` (标准)
- `PARAM_MOUTH_OPEN_Y`
- `MouthOpen`
- `mouth_open_y`

**检查方法**:
1. 在控制台查看 `★ IMPORTANT` 属性
2. 查看模型的.model3.json文件
3. 根据实际参数名调整代码

## 模型文件检查 📄

当前使用的模型: `/Resources/Hiyori/Hiyori.model3.json`

可以手动检查这个文件的参数定义：
```json
{
  "Parameters": [
    {
      "Id": "ParamMouthOpenY",
      "GroupId": "",
      "Name": "口 開閉"
    }
  ]
}
```

## 下一步行动 🎯

1. **运行应用并播放语音**
2. **查看控制台输出**
3. **根据日志分析问题**：
   - 音频分析是否正常？
   - 数据是否传递到Live2D？
   - 哪些API调用成功/失败？
4. **如果API调用失败**，需要根据实际的Live2D实例结构调整参数名
5. **如果模型参数名不匹配**，需要查看模型文件或尝试其他参数名

---

**请运行应用，播放语音，并将控制台的完整输出发给我，我会帮你分析具体问题！** 🚀