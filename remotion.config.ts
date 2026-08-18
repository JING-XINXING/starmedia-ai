// Remotion 配置文件
// 参考: https://www.remotion.dev/docs/config

export default {
  // 视频输出配置
  ffmpegExecutable: "ffmpeg",
  ffprobeExecutable: "ffprobe",
  
  // 默认视频设置
  defaultProps: {
    width: 1920,
    height: 1080,
    fps: 30,
  },
  
  // 端口配置
  port: 48901,
  
  // 日志级别
  logLevel: "verbose",
  
  // 预览设置
  preview: {
    openBrowser: false,
  },
};
