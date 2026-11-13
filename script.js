// 全局变量
let currentEditingElement = null;
let draggedElement = null;
let contentSections = [];
let sectionCounter = 0;
let floatingImages = [];
let imageCounter = 0;
let globalImages = [];
let isSectionEditMode = false; // 分区编辑模式标志

// 统一的画布高度获取函数
function getCanvasHeight() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return 0;
  
  // 优先使用 scrollHeight，因为它包含了所有内容的高度
  // 如果 scrollHeight 为 0，则使用 offsetHeight
  const height = canvas.scrollHeight || canvas.offsetHeight || canvas.clientHeight;
  
  // 确保高度至少为视口高度
  const viewportHeight = window.innerHeight;
  return Math.max(height, viewportHeight);
}

// 重新计算所有底部图片的位置
function recalculateBottomImages() {
  const bottomImages = globalImages.filter(img => img.verticalAlignment === 'bottom');
  
  bottomImages.forEach(imageData => {
    const imageContainer = document.getElementById(imageData.id);
    if (imageContainer) {
      // 使用统一的画布高度获取函数
      const canvasHeight = getCanvasHeight();
      const imageHeight = imageContainer.offsetHeight;
      const baseBottomPosition = canvasHeight - imageHeight;
      
      // 根据层级调整位置
      const levelOffset = imageData.bottomLayerLevel * 20;
      const finalBottomPosition = baseBottomPosition - levelOffset;
      
      // 设置图片位置
      imageContainer.style.setProperty('top', finalBottomPosition + 'px', 'important');
      imageData.y = finalBottomPosition;
      
      console.log(`重新计算底部图片位置: ${imageData.originalName || imageData.id}, 新位置: ${finalBottomPosition}px`);
    }
  });
}

// QR Code相关函数
function handleQRCodeClick(sectionId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = function(e) {
    const file = e.target.files[0];
    if (file) {
      uploadQRCode(sectionId, file);
    }
  };
  input.click();
}

function uploadQRCode(sectionId, file) {
  console.log('开始上传QR Code:', { sectionId, fileName: file.name, fileSize: file.size });
  
  const reader = new FileReader();
  reader.onload = function(e) {
    console.log('文件读取完成，开始处理');
    
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      console.log('找到section:', section.id);
      section.qrCode = e.target.result;
      console.log('QR Code数据已保存到section');
      
      // 直接更新DOM元素，避免完全重新渲染
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      if (sectionElement) {
        const qrElement = sectionElement.querySelector('.qr-code');
        if (qrElement) {
          const imgElement = qrElement.querySelector('img');
          if (imgElement) {
            imgElement.src = e.target.result;
            qrElement.classList.add('has-image');
            console.log('QR Code图片已直接更新到DOM');
          }
        }
      }
      
      console.log('QR Code上传成功');
    } else {
      console.error('未找到section:', sectionId);
    }
  };
  
  reader.onerror = function(error) {
    console.error('文件读取失败:', error);
  };
  
  reader.readAsDataURL(file);
}

function uploadQRCodeFromPanel(sectionId, input) {
  console.log('从面板上传QR Code:', sectionId);
  const file = input.files[0];
  if (file) {
    console.log('找到文件:', file.name);
    uploadQRCode(sectionId, file);
  } else {
    console.error('未找到文件');
  }
}

function removeQRCode(sectionId) {
  console.log('移除QR Code:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.qrCode = null;
    console.log('QR Code数据已清除');
    
    // 强制重新渲染
    renderContent();
    console.log('QR Code已移除，页面已重新渲染');
  } else {
    console.error('未找到section:', sectionId);
  }
}

// 调试开关 - 在控制台设置 window.DEBUG_DRAG = true 来启用拖拽性能监控
window.DEBUG_DRAG = false;

// 全局监控函数：检查整个页面布局
window.checkPageLayout = function() {
  const canvas = document.getElementById('canvas');
  const canvasWrapper = document.querySelector('.canvas-wrapper');
  
  if (!canvas || !canvasWrapper) {
    console.log('找不到canvas元素');
    return;
  }
  
  const canvasRect = canvas.getBoundingClientRect();
  const wrapperRect = canvasWrapper.getBoundingClientRect();
  
  console.log('=== 页面布局检查 ===');
  console.log('Canvas位置:', canvasRect);
  console.log('Canvas宽度:', canvasRect.width, '高度:', canvasRect.height);
  console.log('Wrapper位置:', wrapperRect);
  console.log('Wrapper宽度:', wrapperRect.width, '高度:', wrapperRect.height);
  
  // 检查canvas是否变形
  const canvasStyle = window.getComputedStyle(canvas);
  const wrapperStyle = window.getComputedStyle(canvasWrapper);
  
  console.log('Canvas Transform:', canvasStyle.transform);
  console.log('Wrapper Transform:', wrapperStyle.transform);
  
  const canvasDeformed = Math.abs(canvasRect.width - 1125) > 10;
  const wrapperDeformed = Math.abs(wrapperRect.width - 1125) > 10;
  
  console.log('Canvas是否变形:', canvasDeformed ? '是' : '否');
  console.log('Wrapper是否变形:', wrapperDeformed ? '是' : '否');
  
  return {
    canvas: { rect: canvasRect, style: canvasStyle, deformed: canvasDeformed },
    wrapper: { rect: wrapperRect, style: wrapperStyle, deformed: wrapperDeformed }
  };
};

// 调试函数：检查区域是否发生倾斜
window.checkSectionShape = function(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('找不到区域:', sectionId);
    return;
  }
  
  const rect = sectionElement.getBoundingClientRect();
  const computedStyle = window.getComputedStyle(sectionElement);
  
  console.log('=== 区域形状检查 ===');
  console.log('区域ID:', sectionId);
  console.log('位置:', rect);
  console.log('宽度:', rect.width, '高度:', rect.height);
  console.log('Transform:', computedStyle.transform);
  console.log('Skew:', computedStyle.skew);
  console.log('Rotate:', computedStyle.rotate);
  console.log('Width:', computedStyle.width);
  console.log('Height:', computedStyle.height);
  console.log('Background Size:', computedStyle.backgroundSize);
  console.log('Background Position:', computedStyle.backgroundPosition);
  console.log('Display:', computedStyle.display);
  console.log('Position:', computedStyle.position);
  console.log('Box Sizing:', computedStyle.boxSizing);
  console.log('Overflow:', computedStyle.overflow);
  
  // 检查是否倾斜
  const isSkewed = computedStyle.transform !== 'none' || 
                   computedStyle.skew !== 'none' || 
                   computedStyle.rotate !== 'none';
  
  // 检查背景图片设置是否正确
  const hasCorrectBackground = computedStyle.backgroundSize === '100% auto' && 
                              computedStyle.backgroundPosition === 'top center';
  
  // 检查区域是否变形（通过比较宽度和高度比例）
  const isDeformed = Math.abs(rect.width - 1125) > 10; // 如果宽度偏离太多
  
  console.log('是否倾斜:', isSkewed ? '是' : '否');
  console.log('背景设置正确:', hasCorrectBackground ? '是' : '否');
  console.log('是否变形:', isDeformed ? '是' : '否');
  console.log('宽度偏离:', Math.abs(rect.width - 1125), 'px');
  
  return {
    element: sectionElement,
    rect: rect,
    isSkewed: isSkewed,
    hasCorrectBackground: hasCorrectBackground,
    isDeformed: isDeformed,
    transform: computedStyle.transform,
    skew: computedStyle.skew,
    rotate: computedStyle.rotate,
    backgroundSize: computedStyle.backgroundSize,
    backgroundPosition: computedStyle.backgroundPosition,
    display: computedStyle.display,
    position: computedStyle.position,
    boxSizing: computedStyle.boxSizing,
    overflow: computedStyle.overflow
  };
};

// 调试编辑样式功能
window.debugEditStyle = function() {
  console.log('=== 编辑样式功能调试 ===');
  
  // 检查编辑面板
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  console.log('编辑面板存在:', !!editorPanel);
  
  if (editorPanel) {
    const sectionId = editorPanel.getAttribute('data-section-id');
    console.log('编辑的section ID:', sectionId);
    
    // 检查section
    const section = contentSections.find(s => s.id === sectionId);
    console.log('找到section:', !!section);
    
    if (section) {
      console.log('section.titleBarStyle:', section.titleBarStyle);
      
      // 检查目标元素
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      console.log('section元素存在:', !!sectionElement);
      
      if (sectionElement) {
        const titleBar = sectionElement.querySelector('.section-title-bar');
        const contentTitle = sectionElement.querySelector('.content-title');
        console.log('找到的元素:', { titleBar: !!titleBar, contentTitle: !!contentTitle });
      }
    }
  }
  
  // 检查全局函数
  console.log('全局函数存在:', {
    calculateFontWidth: !!window.calculateFontWidth,
    recalculateFontWidth: !!window.recalculateFontWidth
  });
  
  // 检查控件
  const controls = document.querySelectorAll('.title-bar-inline-editor select, .title-bar-inline-editor input');
  console.log('编辑面板控件数量:', controls.length);
  
  return {
    editorPanel: !!editorPanel,
    controlsCount: controls.length
  };
};

// 全局变量
let currentEditingSectionId = null;

// 选择模式相关变量
let isClickCopyMode = false;
let isMergeMode = false;
let selectedSectionsForMerge = [];

// 全局层级管理系统
let globalLayerManager = {
  layers: [],
  nextZIndex: 1000,
  
  // 添加图层
  addLayer: function(layer) {
    layer.zIndex = this.nextZIndex++;
    this.layers.push(layer);
    this.sortLayers();
    this.applyZIndex(layer);
  },
  
  // 移除图层
  removeLayer: function(layerId) {
    this.layers = this.layers.filter(layer => layer.id !== layerId);
  },
  
  // 置顶图层
  bringToFront: function(layerId) {
    const layer = this.layers.find(l => l.id === layerId);
    if (layer) {
      layer.zIndex = this.nextZIndex++;
      this.sortLayers();
      this.applyZIndex(layer);
    }
  },
  
  // 置底图层 - 修复逻辑，确保在渐变背景之上
  sendToBack: function(layerId) {
    const layer = this.layers.find(l => l.id === layerId);
    if (layer) {
      // 设置zIndex为10，确保在渐变背景（z-index: 0）之上，但在文字内容（z-index: 50）之下
      layer.zIndex = 10;
      this.sortLayers();
      this.applyZIndex(layer);
    }
  },
  
  // 设置背景图层
  setAsBackground: function(layerId) {
    const layer = this.layers.find(l => l.id === layerId);
    if (layer) {
      layer.zIndex = 0; // 背景图层zIndex为0，在最底层
      this.sortLayers();
      this.applyZIndex(layer);
    }
  },
  
  // 排序图层
  sortLayers: function() {
    this.layers.sort((a, b) => a.zIndex - b.zIndex);
  },
  
  // 应用zIndex到DOM元素
  applyZIndex: function(layer) {
    if (layer.type === 'image') {
      const imageElement = document.getElementById(layer.id);
      if (imageElement) {
        imageElement.style.zIndex = layer.zIndex;
        
        // 确保控制面板始终在最上层
        const controlsPanel = imageElement.querySelector('.image-controls-panel');
        if (controlsPanel) {
          controlsPanel.style.zIndex = layer.zIndex + 1000;
        }
      }
    } else if (layer.type === 'section') {
      const sectionElement = document.querySelector(`[data-id="${layer.id}"]`);
      if (sectionElement) {
        sectionElement.style.zIndex = layer.zIndex;
      }
    }
  },
  
  // 获取所有图层信息
  getAllLayers: function() {
    return this.layers.map(layer => ({
      id: layer.id,
      name: layer.name,
      type: layer.type,
      zIndex: layer.zIndex,
      visible: layer.visible !== false
    }));
  }
};

// 默认内容模板 - 保持原有的完整H5内容
const defaultContent = [

  {
    id: 'hero',
    type: 'hero',
    title: '安全风控平台部<br>限时激励等你来拿！',
    titleAlign: 'center',
    titleFontSize: '105px', // 设置默认标题字号为105px
    subtitle: '邀你共建坚不可摧的安全长城！<br>加入我们的专业团队！',
    subtitleAlign: 'center',
    subtitleFontSize: '48px', // 设置默认副标题字号为48px
    subtitleLineHeight: '1.2', // 设置默认副标题行间距为1.2
    titleTopOffset: 176, // 设置默认主标题位置为176px
    subtitleTopOffset: 156, // 设置默认副标题位置为156px
    logo: '资源 4.png',
    logoSize: 90, // 设置默认logo大小为90px
    logoVerticalPosition: 9, // 设置默认logo垂直位置为9%
    logoScale: 90, // 设置默认logo缩放为90%
    backgroundColor: 'transparent'
  },
  {
    id: 'team-intro',
    type: 'paragraph',
    title: '团队介绍',
    titleAlign: 'center',
    titlePaddingLeft: '0px',
    titlePaddingRight: '0px',
    sectionTitleFontSize: '54px',
    contentFontSize: '40px',
    contentLineHeight: '1.5',
    contentLetterSpacing: '0.7px',
    contentTextIndent: '0px',
    contentMarginLeft: '0px',
    contentMarginRight: '0px',
    contentMarginTop: '50px',
    content: '小红书安全风控平台部主要负责公司内安全全、业务风控、信息安全的打通和建设及各风险管理工作。我们通过AI建模、大数据、情报及防御体系整合多模块交叉支持整体安全风控平台，致力以亿级用户和内容生态保障社区环境，同时保障系统架构的业务弹性与稳定性。除与通用安全防护密切协作外，内容安全算法工程团队在同时也支撑公司广告、生态部门平台输出，已成整体社区的内容安全核心队伍。',
    backgroundColor: 'transparent',
    sectionHeight: 840
  },
  {
    id: 'jobs',
    type: 'list',
    title: '岗位内容',
    titleAlign: 'center',
    titlePaddingLeft: '0px',
    sectionTitleFontSize: '54px',
    contentMarginTop: '50px',
    contentFontSize: '40px',
    contentLineHeight: '1.5',
    content: '<p>内容安全算法工程师 - 大模型/商业化大模型方向</p><p>内容安全算法工程师 - 人脸方向</p><p>内容安全算法工程师 - OCR方向</p><p>内容安全算法工程师 - NLP方向</p><p>🔥 资深研发工程师 - 业务风控方向</p><p>Android逆向开发工程师</p><p>风控算法工程师</p><p>风控策略产品</p>',
    backgroundColor: 'transparent'
  },
  {
    id: 'jobs2',
    type: 'list',
    title: '岗位内容',
    titleAlign: 'center',
    titlePaddingLeft: '0px',
    sectionTitleFontSize: '54px',
    contentMarginTop: '50px',
    contentFontSize: '40px',
    contentLineHeight: '1.5',
    content: '<p>内容安全算法工程师 - 大模型/商业化大模型方向</p><p>内容安全算法工程师 - 人脸方向</p><p>内容安全算法工程师 - OCR方向</p><p>内容安全算法工程师 - NLP方向</p><p>🔥 资深研发工程师 - 业务风控方向</p><p>Android逆向开发工程师</p><p>风控算法工程师</p><p>风控策略产品</p>',
    backgroundColor: 'transparent'
  },
  {
    id: 'qr-section',
    type: 'paragraph',
    title: '扫码投递',
    titleAlign: 'center',
    titlePaddingLeft: '0px',
    sectionTitleFontSize: '54px',
    contentAlign: 'center',
    contentFontSize: '40px',
    contentLineHeight: '1.5',
    contentMarginTop: '50px',
    content: '扫码投递,锁定资格!\n欢迎发送简历至薇恩\nweien4@xiaohongshu.com\n(主题:安全风控团队+姓名+岗位)\n推荐有奖,欢迎咨询',
    backgroundColor: 'transparent',
    qrCode: '二维码.png',
    qrVerticalPosition: 100,
    qrScale: 200,
    sectionHeight: 800
  }
];

// 初始化
document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM加载完成，开始初始化...');
  initializeApp();
});

// 智能文本换行和响应式字号系统
window.textLineBreakManager = {
  // 根据字号自动调整行高
  adjustLineHeightByFontSize: function(element, fontSize) {
    const baseSize = parseFloat(element.style.getPropertyValue('--base-font-size')) || 
                    parseFloat(getComputedStyle(element).getPropertyValue('--base-font-size')) || 
                    20;
    const baseRatio = parseFloat(element.style.getPropertyValue('--line-height-ratio')) || 
                     parseFloat(getComputedStyle(element).getPropertyValue('--line-height-ratio')) || 
                     1.5;
    
    // 字号越大，行高比例越小（避免过于松散）
    let adjustedRatio = baseRatio;
    const fontSizeNum = parseFloat(fontSize);
    
    if (fontSizeNum > baseSize) {
      // 字号增大时，行高比例略微减小
      const scaleFactor = fontSizeNum / baseSize;
      adjustedRatio = baseRatio * Math.max(0.9, 1 - (scaleFactor - 1) * 0.1);
    } else if (fontSizeNum < baseSize) {
      // 字号减小时，行高比例略微增大
      const scaleFactor = baseSize / fontSizeNum;
      adjustedRatio = baseRatio * Math.min(2.0, 1 + (scaleFactor - 1) * 0.1);
    }
    
    element.style.lineHeight = adjustedRatio.toFixed(2);
    console.log(`字号调整: ${fontSize} -> 行间距: ${adjustedRatio.toFixed(2)}`);
  },

  // 处理内容换行
  processTextContent: function(content) {
    if (!content) return content;
    
    // 将HTML的<br>标签转换为换行符
    let processedContent = content.replace(/<br\s*\/?>/gi, '\n');
    
    // 处理多个连续空格
    processedContent = processedContent.replace(/\s+/g, ' ');
    
    // 处理多个连续换行
    processedContent = processedContent.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    return processedContent;
  },

  // 智能换行检测和优化
  optimizeTextLayout: function(element) {
    if (!element) return;
    
    const computedStyle = window.getComputedStyle(element);
    const containerWidth = element.offsetWidth;
    const fontSize = parseFloat(computedStyle.fontSize);
    
    // 计算大致每行能容纳的字符数（中文字符按2个字符宽度计算）
    const avgCharWidth = fontSize * 0.6; // 大概估算
    const charsPerLine = Math.floor(containerWidth / avgCharWidth);
    
    console.log(`文本布局优化: 容器宽度=${containerWidth}px, 字号=${fontSize}px, 预计每行字符数=${charsPerLine}`);
    
    // 如果容器很窄，调整字号
    if (charsPerLine < 10 && fontSize > 14) {
      const newFontSize = Math.max(14, fontSize * 0.9);
      element.style.fontSize = newFontSize + 'px';
      this.adjustLineHeightByFontSize(element, newFontSize);
      console.log(`容器过窄，调整字号: ${fontSize}px -> ${newFontSize}px`);
    }
  },

  // 应用到所有文本元素
  applyToAllText: function() {
    // 只处理内容文本，不处理标题
    const textElements = document.querySelectorAll('.text');
    textElements.forEach(element => {
      // 优化布局
      this.optimizeTextLayout(element);
    });
  },

  // 手动换行优化工具
  manualLineBreakOptimize: function(sectionId) {
    const section = document.querySelector(`[data-id="${sectionId}"]`);
    if (!section) return;
    
    const textElements = section.querySelectorAll('.text');
    textElements.forEach(element => {
      console.log('手动优化区域:', sectionId);
      this.optimizeTextLayout(element);
      
      // 检查是否需要添加换行
      const text = element.textContent;
      if (text && text.length > 50) {
        // 简单的中文句号换行优化
        const optimizedText = text.replace(/。(?!\s*$)/g, '。\n');
        if (optimizedText !== text) {
          element.innerHTML = optimizedText;
          console.log('应用句号换行优化');
        }
      }
    });
  }
};

// 创建标题宽度调试工具
window.debugTitleWidth = function() {
  const titles = document.querySelectorAll('.section-title-bar, .content-title');
  console.log('=== 标题宽度调试信息 ===');
  titles.forEach((title, index) => {
    const computedStyle = window.getComputedStyle(title);
    const sectionId = title.closest('[data-id]')?.getAttribute('data-id');
    const section = contentSections.find(s => s.id === sectionId);
    
    console.log(`标题 ${index + 1} (${sectionId}):`, {
      offsetWidth: title.offsetWidth,
      clientWidth: title.clientWidth,
      style_width: title.style.width,
      style_minWidth: title.style.minWidth,
      style_maxWidth: title.style.maxWidth,
      computed_width: computedStyle.width,
      computed_minWidth: computedStyle.minWidth,
      computed_maxWidth: computedStyle.maxWidth,
      textContent: title.textContent.substring(0, 20) + '...',
      titleBarStyle: section?.titleBarStyle
    });
  });
  console.log('=== 调试信息结束 ===');
};

// 初始化应用
function initializeApp() {
  console.log('开始初始化应用...');
  
  loadSavedConfig(); // 先加载配置
  setupCanvas(); // 再设置画布
  
  // 为现有图片数据添加不等比例缩放属性
  addScalePropertiesToExistingImages();
  
  // 重新创建浮动图片
  floatingImages.forEach(imageData => {
    createFloatingImageElement(imageData);
  });
  

  
  // 初始化全局图片系统
  initializeGlobalImages();
  

  
  updateContentStats();
  setupEventListeners();
  

  
  // 确保内容显示
  setTimeout(() => {
    console.log('最终检查：内容区域数量:', contentSections.length);
    if (contentSections.length === 0) {
      console.log('强制加载默认内容');
      contentSections = JSON.parse(JSON.stringify(defaultContent));
      renderContent();
      updateContentStats();
    }
    
    // 重置所有区域背景为透明
    resetAllSectionBackgrounds();
    
    // 在内容渲染完成后初始化间距控制
    setTimeout(() => {
      initializeSpacingControls();
      // 测试标题栏编辑功能
      testTitleBarEdit();
      
      // 应用智能文本换行系统
      if (window.textLineBreakManager) {
        window.textLineBreakManager.applyToAllText();
        
        // 监听窗口大小变化，重新优化文本布局
        let resizeTimeout;
        window.addEventListener('resize', () => {
          clearTimeout(resizeTimeout);
          resizeTimeout = setTimeout(() => {
            console.log('窗口大小改变，重新优化文本布局');
            window.textLineBreakManager.applyToAllText();
          }, 300);
        });
      }
      
              // 添加调试提示
        console.log('🔧 调试工具已加载！');
console.log('📝 文本换行优化系统已启用！');
console.log('📐 段落样式编辑器已可用！');
console.log('使用 window.debugTitleWidth() 查看标题宽度信息');
console.log('使用 window.debugTitleAlignment() 检查标题对齐设置');
console.log('使用 window.textLineBreakManager.applyToAllText() 重新优化所有文本布局');
console.log('使用 window.textLineBreakManager.manualLineBreakOptimize("section-id") 手动优化特定区域');
console.log('点击区域设置面板中的"📝"按钮可打开段落样式编辑器');

// 调试函数：检查所有区域的标题对齐设置
window.debugTitleAlignment = function() {
  console.log('=== 区域标题对齐设置调试 ===');
  contentSections.forEach((section, index) => {
    console.log(`区域 ${index + 1} (${section.id}):`, {
      title: section.title,
      type: section.type,
      titleAlign: section.titleAlign || '未设置',
      subtitleAlign: section.subtitleAlign || '未设置'
    });
    
    // 检查DOM中的实际对齐
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    if (sectionElement) {
      const titleElement = sectionElement.querySelector('.content-title, .section-title-bar, .hero-title');
      if (titleElement) {
        const computedStyle = window.getComputedStyle(titleElement);
        console.log(`  DOM中实际对齐: ${computedStyle.textAlign}`);
      }
    }
  });
  console.log('=== 调试结束 ===');
};

// 调试函数：检查标题框宽度控制
window.debugTitleBarWidth = function(sectionId) {
  console.log('=== 标题框宽度控制调试 ===');
  
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    console.log('Section数据:', {
      id: section.id,
      title: section.title,
      titleBarWidth: section.titleBarWidth
    });
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElements = sectionElement.querySelectorAll('.section-title-bar, .content-title, .hero-title');
    console.log('找到标题元素数量:', titleElements.length);
    
    titleElements.forEach((element, index) => {
      const computedStyle = window.getComputedStyle(element);
      console.log(`标题元素 ${index} (${element.className}):`, {
        width: computedStyle.width,
        maxWidth: computedStyle.maxWidth,
        minWidth: computedStyle.minWidth,
        inlineWidth: element.style.width,
        inlineMaxWidth: element.style.maxWidth,
        inlineMinWidth: element.style.minWidth
      });
    });
  } else {
    console.log('未找到section元素');
  }
  
  console.log('=== 调试结束 ===');
};

// 调试函数：检查QR Code状态
window.debugQRCode = function(sectionId) {
  console.log('=== QR Code调试 ===');
  
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    console.log('Section数据:', {
      id: section.id,
      title: section.title,
      qrCode: section.qrCode ? '已设置' : '未设置'
    });
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const qrCodeElement = sectionElement.querySelector('.qr-code');
    if (qrCodeElement) {
      console.log('QR Code元素:', {
        className: qrCodeElement.className,
        hasImage: qrCodeElement.classList.contains('has-image'),
        imgSrc: qrCodeElement.querySelector('img')?.src || '无图片'
      });
    } else {
      console.log('未找到QR Code元素');
    }
  } else {
    console.log('未找到section元素');
  }
  
  console.log('=== 调试结束 ===');
};



    }, 100);
  }, 200);
}



// 设置画布
function setupCanvas() {
  // 设置默认画布宽度为H5模板尺寸，高度自适应
  document.getElementById('canvasWidth').value = 1125;
  updateCanvas();
  renderContent();
  setupDragAndDrop(); // 确保拖拽功能正常工作
}

// 更新画布尺寸
function updateCanvas() {
  const canvas = document.getElementById('canvas');
  const slider = document.getElementById('canvasWidth');
  const input = document.getElementById('canvasWidthInput');
  const valueDisplay = document.getElementById('canvasWidthValue');
  
  const width = slider.value;
  
  // 同步输入框和显示值
  if (input) input.value = width;
  valueDisplay.textContent = width;
  
  canvas.style.width = width + 'px';
  canvas.style.height = 'auto'; // 高度自适应内容
  
  // 更新所有标题框的宽度，让它们自适应画布宽度
  updateAllTitleBarWidths(width);
  
  // 重新应用所有区域的背景图片样式，以适应新的画布宽度
  contentSections.forEach(section => {
    if (section.backgroundImage) {
      applySectionStyles(section.id);
    }
  });
}

// 更新所有标题框宽度以自适应画布宽度
function updateAllTitleBarWidths(canvasWidth) {
  // 获取所有标题框元素
  const titleBars = document.querySelectorAll('.content-title, .section-title-bar');
  
  titleBars.forEach(titleBar => {
    // 检查是否有固定宽度设置
    const currentWidth = titleBar.style.width;
    const currentMaxWidth = titleBar.style.maxWidth;
    const currentMinWidth = titleBar.style.minWidth;
    
    // 如果标题框有固定宽度设置，需要重新计算
    if (currentWidth && currentWidth !== 'auto' && currentWidth !== '100%') {
      // 获取当前画布的实际宽度（减去内边距）
      const section = titleBar.closest('.section, .hero');
      if (section) {
        const sectionPadding = parseInt(window.getComputedStyle(section).paddingLeft) + 
                              parseInt(window.getComputedStyle(section).paddingRight);
        const availableWidth = canvasWidth - sectionPadding;
        
        // 如果标题框宽度超过可用宽度，则调整为可用宽度
        const titleWidth = parseInt(currentWidth);
        if (titleWidth > availableWidth) {
          titleBar.style.width = availableWidth + 'px';
          titleBar.style.maxWidth = availableWidth + 'px';
          titleBar.style.minWidth = 'auto';
        }
      }
    } else {
      // 如果标题框没有固定宽度，确保它是100%宽度
      titleBar.style.width = '100%';
      titleBar.style.maxWidth = 'none';
      titleBar.style.minWidth = 'auto';
    }
  });
}

// 从输入框更新画布宽度
function updateCanvasFromInput() {
  const input = document.getElementById('canvasWidthInput');
  const slider = document.getElementById('canvasWidth');
  const valueDisplay = document.getElementById('canvasWidthValue');
  
  let value = parseInt(input.value);
  
  // 验证输入值
  if (value < 300) value = 300;
  if (value > 1500) value = 1500;
  
  // 同步滑块和显示值
  slider.value = value;
  input.value = value;
  valueDisplay.textContent = value;
  
  // 更新画布宽度
  updateCanvas();
}

// 渲染内容
function renderContent() {
  const canvas = document.getElementById('canvas');
  if (!canvas) {
    console.error('Canvas元素不存在！');
    return;
  }
  
  // 在清空画布前保存所有状态
  if (canvas.children.length > 0) {
    StateManager.saveAllStates();
  }
  
  canvas.innerHTML = '';
  
  console.log('渲染内容，区域数量:', contentSections.length);
  
  if (contentSections.length === 0) {
    console.log('没有内容区域，使用默认内容');
    contentSections = JSON.parse(JSON.stringify(defaultContent));
  }
  
  contentSections.forEach((section, index) => {
    console.log(`渲染区域 ${index + 1}:`, section.type, section.title);
    const sectionElement = createSectionElement(section);
    canvas.appendChild(sectionElement);
    
    // 应用保存的样式
    if (section.backgroundImage || (section.backgroundColor && section.backgroundColor !== 'transparent') || 
        section.fontFamily || section.fontSize || section.textAlign || section.textColor || section.fontWeight || section.fontStyle ||
        section.titleFontFamily || section.titleFontSize || section.titleColor ||
        section.subtitleFontFamily || section.subtitleFontSize || section.subtitleColor ||
        section.sectionTitleFontFamily || section.sectionTitleFontSize || section.sectionTitleColor ||
        section.sectionContentFontFamily || section.sectionContentFontSize || section.sectionContentColor ||
        section.type === 'merged') {
      applySectionStyles(section.id);
    }
    
    // 裁切手柄已在createSectionElement中自动添加
  });
  
  console.log('渲染完成，canvas子元素数量:', canvas.children.length);
  
  // 设置拖拽和点击事件
  setupDragAndDrop();
  
  // 如果当前在选择模式下，重新应用选择样式
  if (currentSelectionMode) {
    addSelectionStyles();
  }
  

  renderGlobalImages();
  

  updateAllSectionsEditMode();


  StateManager.restoreAllStates();
  
  // 初始化logo默认参数
  setTimeout(() => {
    const heroSections = contentSections.filter(section => section.type === 'hero');
    heroSections.forEach(section => {
      const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
      if (sectionElement) {
        const logoElement = sectionElement.querySelector('.logo');
        if (logoElement) {
          // 应用默认的垂直位置参数（9%）
          if (section.logoVerticalPosition !== undefined) {
            logoElement.style.setProperty('--logo-vertical-position', section.logoVerticalPosition + '%');
          }
          
          // 应用默认的缩放参数（90%）
          if (section.logoScale !== undefined) {
            logoElement.style.setProperty('--logo-scale', (section.logoScale / 100));
          }
          
          // 应用默认的大小参数（90px）
          const logoImg = logoElement.querySelector('img');
          if (logoImg && section.logoSize !== undefined) {
            logoImg.style.height = section.logoSize + 'px';
            logoImg.style.width = 'auto';
          }
          
          console.log(`应用logo默认参数到${section.id}: 位置${section.logoVerticalPosition}%, 缩放${section.logoScale}%, 大小${section.logoSize}px`);
        }
      }
    });
  }, 100);
  
  

  StateManager.restoreAllStates();
}


function createTable(tableData, tableStyle = 'default') {
  let tableHTML = `<table class="table table-${tableStyle}">`;
  tableData.forEach(row => {
    tableHTML += '<tr>';
    row.forEach(cell => {
      tableHTML += `<td>${cell}</td>`;
    });
    tableHTML += '</tr>';
  });
  tableHTML += '</table>';
  return tableHTML;
}

// 使表格可编辑
function makeTableEditable(table, section) {
  // 检查是否已经有控制面板，避免重复添加
  const existingControls = table.parentElement.querySelector('.table-controls');
  if (!existingControls) {
    addTableControls(table, section);
  }
  
  const cells = table.querySelectorAll('td');
  
  cells.forEach((cell, index) => {
    // 避免重复添加事件监听器
    if (cell.contentEditable !== 'true') {
      cell.contentEditable = true;
      cell.addEventListener('input', function() {
        // 计算行和列索引
        const rowIndex = Math.floor(index / section.table[0].length);
        const colIndex = index % section.table[0].length;
        
        // 更新表格数据
        if (section.table[rowIndex] && section.table[rowIndex][colIndex] !== undefined) {
          section.table[rowIndex][colIndex] = this.textContent;
        }
      });
      
      cell.addEventListener('click', function(e) {
        e.stopPropagation();
        this.focus();
      });
      
      cell.addEventListener('blur', function() {
        // 保持可编辑状态，不在这里移除
      });
      
      // 添加编辑提示
      cell.setAttribute('data-placeholder', '点击编辑');
    }
  });
}

// 添加表格控制面板
function addTableControls(table, section) {
  // 创建控制面板
  const controlsHTML = `
    <div class="table-controls" style="display: flex; gap: 10px; margin-bottom: 15px; align-items: center; flex-wrap: wrap;">
      <div class="table-control-group">
        <label style="font-size: 14px; color: #666; margin-right: 8px;">表格管理:</label>
        <button onclick="addTableRow('${section.id}')" class="table-btn" title="添加行">+ 行</button>
        <button onclick="addTableColumn('${section.id}')" class="table-btn" title="添加列">+ 列</button>
        <button onclick="deleteTableRow('${section.id}')" class="table-btn delete" title="删除行">- 行</button>
        <button onclick="deleteTableColumn('${section.id}')" class="table-btn delete" title="删除列">- 列</button>
      </div>
            <div class="table-control-group">
        <label style="font-size: 14px; color: #666; margin-right: 8px;">表格样式:</label>
        <select onchange="changeTableStyle('${section.id}', this.value)" onclick="event.stopPropagation()" class="table-style-select" style="padding: 4px 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px;">
          <option value="default" ${section.tableStyle === 'default' ? 'selected' : ''}>默认样式</option>
          <option value="modern" ${section.tableStyle === 'modern' ? 'selected' : ''}>现代简约</option>
          <option value="elegant" ${section.tableStyle === 'elegant' ? 'selected' : ''}>优雅商务</option>
          <option value="minimal" ${section.tableStyle === 'minimal' ? 'selected' : ''}>极简风格</option>
          <option value="gradient" ${section.tableStyle === 'gradient' ? 'selected' : ''}>渐变背景</option>
          <option value="bordered" ${section.tableStyle === 'bordered' ? 'selected' : ''}>边框强调</option>
          <option value="rounded" ${section.tableStyle === 'rounded' ? 'selected' : ''}>圆角设计</option>
        </select>
        <button onclick="showTableCustomPanel('${section.id}')" class="table-custom-btn" style="margin-left: 8px; padding: 4px 8px; background: #667eea; color: white; border: none; border-radius: 4px; font-size: 14px; cursor: pointer;">🎨 自定义</button>
      </div>
      <div class="table-control-group">
        <label style="font-size: 14px; color: #666; margin-right: 8px;">快速设置:</label>
        <button onclick="setTableSize('${section.id}')" class="table-btn" title="设置表格大小">设置大小</button>
        <button onclick="clearTable('${section.id}')" class="table-btn clear" title="清空表格">清空</button>
      </div>
      <div class="table-info" style="font-size: 12px; color: #999; margin-left: auto;">
        当前: ${section.table.length}行 × ${section.table[0]?.length || 0}列
      </div>
    </div>
  `;
  
  // 插入到表格前面
  table.insertAdjacentHTML('beforebegin', controlsHTML);
  
  // 更新表格信息显示
  updateTableInfo(section.id);
}

// 更新表格信息显示
function updateTableInfo(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  const tableInfo = document.querySelector(`[data-id="${sectionId}"] .table-info`);
  if (tableInfo) {
    tableInfo.textContent = `当前: ${section.table.length}行 × ${section.table[0]?.length || 0}列`;
  }
}

// 显示表格自定义面板
function showTableCustomPanel(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 初始化自定义样式设置
  if (!section.customTableStyle) {
    section.customTableStyle = {
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: '#ddd',
      borderRadius: '0px',
      backgroundColor: 'white',
      headerBackgroundColor: '#f8f9fa',
      headerTextColor: '#333',
      cellPadding: '12px 24px',
      fontSize: '20px'
    };
  }
  
  // 创建自定义面板
  const panel = document.createElement('div');
  panel.className = 'table-custom-panel';
  panel.innerHTML = `
    <div class="custom-panel-header">
      <h3>表格样式自定义</h3>
      <button onclick="closeTableCustomPanel()" class="close-btn">×</button>
    </div>
    <div class="custom-panel-content">
      <div class="custom-group">
        <label>边框宽度:</label>
        <input type="range" min="0" max="10" value="${parseInt(section.customTableStyle.borderWidth)}" oninput="updateTableCustomStyle('${sectionId}', 'borderWidth', this.value + 'px')" onchange="updateTableCustomStyle('${sectionId}', 'borderWidth', this.value + 'px')">
        <span>${section.customTableStyle.borderWidth}</span>
      </div>
      
      <div class="custom-group">
        <label>边框样式:</label>
        <select onchange="updateTableCustomStyle('${sectionId}', 'borderStyle', this.value)">
          <option value="solid" ${section.customTableStyle.borderStyle === 'solid' ? 'selected' : ''}>实线</option>
          <option value="dashed" ${section.customTableStyle.borderStyle === 'dashed' ? 'selected' : ''}>虚线</option>
          <option value="dotted" ${section.customTableStyle.borderStyle === 'dotted' ? 'selected' : ''}>点线</option>
          <option value="double" ${section.customTableStyle.borderStyle === 'double' ? 'selected' : ''}>双线</option>
          <option value="none" ${section.customTableStyle.borderStyle === 'none' ? 'selected' : ''}>无边框</option>
        </select>
      </div>
      
      <div class="custom-group">
        <label>边框颜色:</label>
        <input type="color" value="${section.customTableStyle.borderColor}" oninput="updateTableCustomStyle('${sectionId}', 'borderColor', this.value)" onchange="updateTableCustomStyle('${sectionId}', 'borderColor', this.value)">
      </div>
      
      <div class="custom-group">
        <label>圆角半径:</label>
        <input type="range" min="0" max="20" value="${parseInt(section.customTableStyle.borderRadius)}" oninput="updateTableCustomStyle('${sectionId}', 'borderRadius', this.value + 'px')" onchange="updateTableCustomStyle('${sectionId}', 'borderRadius', this.value + 'px')">
        <span>${section.customTableStyle.borderRadius}</span>
      </div>
      
      <div class="custom-group">
        <label>单元格背景:</label>
        <input type="color" value="${section.customTableStyle.backgroundColor}" oninput="updateTableCustomStyle('${sectionId}', 'backgroundColor', this.value)" onchange="updateTableCustomStyle('${sectionId}', 'backgroundColor', this.value)">
      </div>
      
      <div class="custom-group">
        <label>表头背景:</label>
        <input type="color" value="${section.customTableStyle.headerBackgroundColor}" oninput="updateTableCustomStyle('${sectionId}', 'headerBackgroundColor', this.value)" onchange="updateTableCustomStyle('${sectionId}', 'headerBackgroundColor', this.value)">
      </div>
      
      <div class="custom-group">
        <label>表头文字:</label>
        <input type="color" value="${section.customTableStyle.headerTextColor}" oninput="updateTableCustomStyle('${sectionId}', 'headerTextColor', this.value)" onchange="updateTableCustomStyle('${sectionId}', 'headerTextColor', this.value)">
      </div>
      
      <div class="custom-group">
        <label>内边距:</label>
        <input type="range" min="4" max="32" value="${parseInt(section.customTableStyle.cellPadding.split(' ')[0])}" oninput="updateTableCustomStyle('${sectionId}', 'cellPadding', this.value + 'px ' + this.value * 2 + 'px')" onchange="updateTableCustomStyle('${sectionId}', 'cellPadding', this.value + 'px ' + this.value * 2 + 'px')">
        <span>${section.customTableStyle.cellPadding}</span>
      </div>
      
      <div class="custom-group">
        <label>字体大小:</label>
        <input type="range" min="12" max="32" value="${parseInt(section.customTableStyle.fontSize)}" oninput="updateTableCustomStyle('${sectionId}', 'fontSize', this.value + 'px')" onchange="updateTableCustomStyle('${sectionId}', 'fontSize', this.value + 'px')">
        <span>${section.customTableStyle.fontSize}</span>
      </div>
    </div>
    <div class="custom-panel-footer">
      <button onclick="resetTableCustomStyle('${sectionId}')" class="reset-btn">重置样式</button>
      <div class="real-time-notice">✨ 实时预览已开启</div>
    </div>
  `;
  
  // 添加到页面
  document.body.appendChild(panel);
  
  // 显示面板
  setTimeout(() => {
    panel.style.opacity = '1';
    panel.style.transform = 'translateY(0)';
  }, 10);
  
  // 立即应用当前自定义样式
  applyTableCustomStyleRealTime(sectionId);
}

// 更新表格自定义样式
function updateTableCustomStyle(sectionId, property, value) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.customTableStyle) return;
  
  section.customTableStyle[property] = value;
  
  // 更新显示值
  const panel = document.querySelector('.table-custom-panel');
  if (panel) {
    const span = panel.querySelector(`input[onchange*="${property}"]`).nextElementSibling;
    if (span) {
      span.textContent = value;
    }
  }
  
  // 实时应用样式到表格
  applyTableCustomStyleRealTime(sectionId);
}

// 实时应用表格自定义样式
function applyTableCustomStyleRealTime(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.customTableStyle) return;
  
  const table = document.querySelector(`[data-id="${sectionId}"] .table`);
  if (!table) return;
  
  const style = section.customTableStyle;
  
  // 应用自定义样式
  table.style.border = `${style.borderWidth} ${style.borderStyle} ${style.borderColor}`;
  table.style.borderRadius = style.borderRadius;
  table.style.fontSize = style.fontSize;
  
  // 应用单元格样式
  const cells = table.querySelectorAll('th, td');
  cells.forEach(cell => {
    cell.style.padding = style.cellPadding;
    cell.style.backgroundColor = cell.tagName === 'TH' ? style.headerBackgroundColor : style.backgroundColor;
    if (cell.tagName === 'TH') {
      cell.style.color = style.headerTextColor;
    }
  });
}

// 应用表格自定义样式（保留原函数用于兼容）
function applyTableCustomStyle(sectionId) {
  applyTableCustomStyleRealTime(sectionId);
  console.log('自定义表格样式已应用');
}

// 重置表格自定义样式
function resetTableCustomStyle(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 重置自定义样式设置
  section.customTableStyle = {
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#ddd',
    borderRadius: '0px',
    backgroundColor: 'white',
    headerBackgroundColor: '#f8f9fa',
    headerTextColor: '#333',
    cellPadding: '12px 24px',
    fontSize: '20px'
  };
  
  // 实时应用重置的样式
  applyTableCustomStyleRealTime(sectionId);
  
  // 重新渲染面板
  closeTableCustomPanel();
  showTableCustomPanel(sectionId);
}

// 关闭表格自定义面板
function closeTableCustomPanel() {
  const panel = document.querySelector('.table-custom-panel');
  if (panel) {
    panel.style.opacity = '0';
    panel.style.transform = 'translateY(-20px)';
    setTimeout(() => {
      panel.remove();
    }, 300);
  }
}

// 防抖函数
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// 改变表格样式
function changeTableStyle(sectionId, style) {
  // 防止重复调用
  if (changeTableStyle.isProcessing) {
    console.log('表格样式正在处理中，忽略重复调用');
    return;
  }
  
  changeTableStyle.isProcessing = true;
  
  try {
    const section = contentSections.find(s => s.id === sectionId);
    if (!section || !section.table) {
      console.error('找不到区域或表格数据');
      changeTableStyle.isProcessing = false;
      return;
    }
    
    // 保存表格样式设置
    section.tableStyle = style;
    
    // 获取表格元素
    const table = document.querySelector(`[data-id="${sectionId}"] .table`);
    if (!table) {
      console.error('找不到表格元素');
      changeTableStyle.isProcessing = false;
      return;
    }
    
    // 立即应用样式，不使用 requestAnimationFrame 避免延迟
      // 移除所有样式类
  table.classList.remove('table-default', 'table-modern', 'table-elegant', 'table-minimal', 'table-gradient', 'table-bordered', 'table-rounded');
    
    // 添加新的样式类
    table.classList.add(`table-${style}`);
    
    console.log(`表格样式已更改为: ${style}`);
    
    // 立即重置处理状态
    changeTableStyle.isProcessing = false;
    
  } catch (error) {
    console.error('改变表格样式时出错:', error);
    changeTableStyle.isProcessing = false;
  }
}

// 添加表格行
function addTableRow(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  const colCount = section.table[0]?.length || 1;
  const newRow = new Array(colCount).fill('新单元格');
  section.table.push(newRow);
  
  // 直接操作DOM添加新行，不重新渲染
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const table = sectionElement.querySelector('.table');
    if (table) {
      const newRowElement = document.createElement('tr');
      for (let i = 0; i < colCount; i++) {
        const cell = document.createElement('td');
        cell.textContent = '新单元格';
        cell.contentEditable = true;
        cell.setAttribute('data-placeholder', '点击编辑');
        
        // 添加事件监听器
        const cellIndex = (section.table.length - 1) * colCount + i;
        cell.addEventListener('input', function() {
          const rowIndex = Math.floor(cellIndex / section.table[0].length);
          const colIndex = cellIndex % section.table[0].length;
          if (section.table[rowIndex] && section.table[rowIndex][colIndex] !== undefined) {
            section.table[rowIndex][colIndex] = this.textContent;
          }
        });
        
        cell.addEventListener('click', function(e) {
          e.stopPropagation();
          this.focus();
        });
        
        newRowElement.appendChild(cell);
      }
      table.appendChild(newRowElement);
      
      // 更新表格信息显示
      updateTableInfo(sectionId);
    }
  }
}

// 添加表格列
function addTableColumn(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  // 为每一行添加新列
  section.table.forEach(row => {
    row.push('新单元格');
  });
  
  // 直接操作DOM添加新列，不重新渲染
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const table = sectionElement.querySelector('.table');
    if (table) {
      const rows = table.querySelectorAll('tr');
      rows.forEach((row, rowIndex) => {
        const cell = document.createElement('td');
        cell.textContent = '新单元格';
        cell.contentEditable = true;
        cell.setAttribute('data-placeholder', '点击编辑');
        
        // 添加事件监听器
        const colIndex = section.table[rowIndex].length - 1;
        const cellIndex = rowIndex * section.table[rowIndex].length + colIndex;
        cell.addEventListener('input', function() {
          const dataRowIndex = Math.floor(cellIndex / section.table[0].length);
          const dataColIndex = cellIndex % section.table[0].length;
          if (section.table[dataRowIndex] && section.table[dataRowIndex][dataColIndex] !== undefined) {
            section.table[dataRowIndex][dataColIndex] = this.textContent;
          }
        });
        
        cell.addEventListener('click', function(e) {
          e.stopPropagation();
          this.focus();
        });
        
        row.appendChild(cell);
      });
      
      // 更新表格信息显示
      updateTableInfo(sectionId);
    }
  }
}

// 删除表格行
function deleteTableRow(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) {
    alert('表格不存在！');
    return;
  }
  
  // 如果只有一行，询问是否要删除整个表格
  if (section.table.length <= 1) {
    if (confirm('表格只有一行，是否要删除整个表格？')) {
      clearTable(sectionId);
    }
    return;
  }
  
  // 创建行选择对话框
  showRowSelectionDialog(sectionId);
}

// 显示行选择对话框
function showRowSelectionDialog(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  // 创建选择对话框
  const dialogHTML = `
    <div class="row-selection-overlay" id="rowSelectionOverlay">
      <div class="row-selection-dialog">
        <div class="dialog-header">
          <h3>选择要删除的行</h3>
          <button onclick="closeRowSelectionDialog()" class="close-btn">×</button>
        </div>
        <div class="dialog-content">
          <p style="margin-bottom: 15px; color: #666;">请选择要删除的行：</p>
          <div class="row-list">
            ${section.table.map((row, index) => `
              <div class="row-item" data-row-index="${index}">
                <input type="radio" name="selectedRow" id="row${index}" value="${index}">
                <label for="row${index}">
                  第${index + 1}行: ${row.join(' | ')}
                </label>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="dialog-footer">
          <button onclick="closeRowSelectionDialog()" class="cancel-btn">取消</button>
          <button onclick="confirmDeleteRow('${sectionId}')" class="delete-btn">删除选中行</button>
        </div>
      </div>
    </div>
  `;
  
  // 添加到页面
  document.body.insertAdjacentHTML('beforeend', dialogHTML);
  
  // 默认选中最后一行
  const lastRowRadio = document.getElementById(`row${section.table.length - 1}`);
  if (lastRowRadio) {
    lastRowRadio.checked = true;
  }
}

// 关闭行选择对话框
function closeRowSelectionDialog() {
  const overlay = document.getElementById('rowSelectionOverlay');
  if (overlay) {
    overlay.remove();
  }
}

// 确认删除选中的行
function confirmDeleteRow(sectionId) {
  const selectedRow = document.querySelector('input[name="selectedRow"]:checked');
  if (!selectedRow) {
    alert('请选择要删除的行！');
    return;
  }
  
  const rowIndex = parseInt(selectedRow.value);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  if (confirm(`确定要删除第${rowIndex + 1}行吗？`)) {
    // 从数据中删除行
    section.table.splice(rowIndex, 1);
    
    // 重新渲染表格
    renderTable(sectionId);
    
    // 关闭对话框
    closeRowSelectionDialog();
    
    // 更新表格信息显示
    updateTableInfo(sectionId);
    
      console.log(`已删除第${rowIndex + 1}行`);
}

// 重新渲染表格
function renderTable(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 找到现有的表格
  const existingTable = sectionElement.querySelector('.table');
  if (!existingTable) return;
  
  // 清空现有表格内容
  existingTable.innerHTML = '';
  
  // 重新生成表格内容
  section.table.forEach((row, rowIndex) => {
    const tr = document.createElement('tr');
    
    row.forEach((cell, colIndex) => {
      const cellElement = rowIndex === 0 ? document.createElement('th') : document.createElement('td');
      cellElement.textContent = cell;
      cellElement.contentEditable = true;
      cellElement.addEventListener('blur', () => {
        section.table[rowIndex][colIndex] = cellElement.textContent;
      });
      tr.appendChild(cellElement);
    });
    
    existingTable.appendChild(tr);
  });
  
  // 应用表格样式
  applyTableStyle(sectionId);
}
}

// 删除表格列
function deleteTableColumn(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table || !section.table[0]) {
    alert('表格不存在！');
    return;
  }
  
  // 如果只有一列，询问是否要删除整个表格
  if (section.table[0].length <= 1) {
    if (confirm('表格只有一列，是否要删除整个表格？')) {
      clearTable(sectionId);
    }
    return;
  }
  
  // 创建列选择对话框
  showColumnSelectionDialog(sectionId);
}

// 显示列选择对话框
function showColumnSelectionDialog(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table || !section.table[0]) return;
  
  // 创建选择对话框
  const dialogHTML = `
    <div class="column-selection-overlay" id="columnSelectionOverlay">
      <div class="column-selection-dialog">
        <div class="dialog-header">
          <h3>选择要删除的列</h3>
          <button onclick="closeColumnSelectionDialog()" class="close-btn">×</button>
        </div>
        <div class="dialog-content">
          <p style="margin-bottom: 15px; color: #666;">请选择要删除的列：</p>
          <div class="column-list">
            ${section.table[0].map((cell, index) => `
              <div class="column-item" data-column-index="${index}">
                <input type="radio" name="selectedColumn" id="col${index}" value="${index}">
                <label for="col${index}">
                  第${index + 1}列: ${cell}
                </label>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="dialog-footer">
          <button onclick="closeColumnSelectionDialog()" class="cancel-btn">取消</button>
          <button onclick="confirmDeleteColumn('${sectionId}')" class="delete-btn">删除选中列</button>
        </div>
      </div>
    </div>
  `;
  
  // 添加到页面
  document.body.insertAdjacentHTML('beforeend', dialogHTML);
  
  // 默认选中最后一列
  const lastColRadio = document.getElementById(`col${section.table[0].length - 1}`);
  if (lastColRadio) {
    lastColRadio.checked = true;
  }
}

// 关闭列选择对话框
function closeColumnSelectionDialog() {
  const overlay = document.getElementById('columnSelectionOverlay');
  if (overlay) {
    overlay.remove();
  }
}

// 确认删除选中的列
function confirmDeleteColumn(sectionId) {
  const selectedColumn = document.querySelector('input[name="selectedColumn"]:checked');
  if (!selectedColumn) {
    alert('请选择要删除的列！');
    return;
  }
  
  const colIndex = parseInt(selectedColumn.value);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  if (confirm(`确定要删除第${colIndex + 1}列吗？`)) {
    // 从数据中删除列
    section.table.forEach(row => {
      row.splice(colIndex, 1);
    });
    
    // 重新渲染表格
    renderTable(sectionId);
    
    // 关闭对话框
    closeColumnSelectionDialog();
    
    // 更新表格信息显示
    updateTableInfo(sectionId);
    
    console.log(`已删除第${colIndex + 1}列`);
  }
}

// 设置表格大小
function setTableSize(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const currentRows = section.table?.length || 1;
  const currentCols = section.table?.[0]?.length || 1;
  
  // 创建高级表格编辑器
  showTableSizeEditor(sectionId, currentRows, currentCols);
}

// 显示表格大小编辑器
function showTableSizeEditor(sectionId, currentRows, currentCols) {
  const editorHTML = `
    <div class="table-size-editor-overlay" id="tableSizeEditorOverlay">
      <div class="table-size-editor">
        <div class="editor-header">
          <h3>设置表格大小</h3>
          <button onclick="closeTableSizeEditor()" class="close-btn">×</button>
        </div>
        <div class="editor-content">
          <div class="size-input-group">
            <label>行数:</label>
            <input type="number" id="tableRows" value="${currentRows}" min="1" max="20">
            <span class="input-hint">(1-20行)</span>
          </div>
          <div class="size-input-group">
            <label>列数:</label>
            <input type="number" id="tableCols" value="${currentCols}" min="1" max="10">
            <span class="input-hint">(1-10列)</span>
          </div>
          <div class="size-preview">
            <h4>预览:</h4>
            <div id="tablePreview" class="table-preview"></div>
          </div>
        </div>
        <div class="editor-footer">
          <button onclick="closeTableSizeEditor()" class="cancel-btn">取消</button>
          <button onclick="applyTableSize('${sectionId}')" class="apply-btn">应用</button>
        </div>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', editorHTML);
  
  // 添加预览功能
  updateTablePreview();
  
  // 监听输入变化
  document.getElementById('tableRows').addEventListener('input', updateTablePreview);
  document.getElementById('tableCols').addEventListener('input', updateTablePreview);
}

// 更新表格预览
function updateTablePreview() {
  const rows = parseInt(document.getElementById('tableRows').value) || 1;
  const cols = parseInt(document.getElementById('tableCols').value) || 1;
  const preview = document.getElementById('tablePreview');
  
  let previewHTML = '<table class="preview-table">';
  for (let i = 0; i < rows; i++) {
    previewHTML += '<tr>';
    for (let j = 0; j < cols; j++) {
      previewHTML += '<td>单元格</td>';
    }
    previewHTML += '</tr>';
  }
  previewHTML += '</table>';
  
  preview.innerHTML = previewHTML;
}

// 应用表格大小
function applyTableSize(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const rows = parseInt(document.getElementById('tableRows').value);
  const cols = parseInt(document.getElementById('tableCols').value);
  
  if (rows > 0 && cols > 0) {
    // 创建新表格数据
    const newTable = [];
    for (let i = 0; i < rows; i++) {
      const row = [];
      for (let j = 0; j < cols; j++) {
        // 保留原有数据，新单元格填充默认值
        row.push(section.table?.[i]?.[j] || '新单元格');
      }
      newTable.push(row);
    }
    
    section.table = newTable;
    
    // 关闭编辑器
    closeTableSizeEditor();
    
    // 重新渲染内容（这个操作需要重新创建整个表格）
    renderContent();
    
    // 重新进入编辑模式并保持表格编辑状态
    setTimeout(() => {
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      if (sectionElement) {
        startInlineEdit(sectionElement, section);
        // 更新表格信息显示
        updateTableInfo(sectionId);
      }
    }, 100);
  } else {
    alert('行数和列数必须大于0！');
  }
}

// 关闭表格大小编辑器
function closeTableSizeEditor() {
  const overlay = document.getElementById('tableSizeEditorOverlay');
  if (overlay) {
    overlay.remove();
  }
}

// 清空表格
function clearTable(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.table) return;
  
  if (confirm('确定要清空表格内容吗？')) {
    const rows = section.table.length;
    const cols = section.table[0]?.length || 0;
    
    // 清空所有单元格内容
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        section.table[i][j] = '';
      }
    }
    
    // 直接操作DOM清空表格内容，不重新渲染
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    if (sectionElement) {
      const table = sectionElement.querySelector('.table');
      if (table) {
        const cells = table.querySelectorAll('td');
        cells.forEach(cell => {
          cell.textContent = '';
        });
        
        // 更新表格信息显示
        updateTableInfo(sectionId);
      }
    }
  }
}

// 创建区域元素
function createSectionElement(section) {
  const element = document.createElement('div');
  element.className = `section ${section.type === 'hero' ? 'hero' : ''} ${section.type === 'merged' ? 'merged' : ''}`;
  element.setAttribute('data-id', section.id);
  element.setAttribute('data-type', 'section');
  element.setAttribute('draggable', true);
  
  // 根据当前编辑模式添加对应的类名
  if (isSectionEditMode) {
    element.classList.add('section-edit-mode');
  } else {
    element.classList.add('content-edit-mode');
  }
  
  // 如果是合并区域，确保有正确的布局
  if (section.type === 'merged') {
    // 在渲染完成后应用Logo样式
    setTimeout(() => {
      if (section.originalSections) {
        section.originalSections.forEach((originalSection, index) => {
          if (originalSection.type === 'hero') {
            applyMergedLogoStyles(section.id, index);
          }
        });
      }
    }, 100);
  }
  
  // 添加到全局层级管理器
  globalLayerManager.addLayer({
    id: section.id,
    name: section.title || section.id,
    type: 'section',
    visible: true
  });
  
  // 创建外部控制面板容器
  const externalControls = document.createElement('div');
  externalControls.className = 'external-controls';
  
  // 添加拖拽手柄
  const dragHandle = document.createElement('div');
  dragHandle.className = 'drag-handle';
  dragHandle.textContent = '拖拽';
  externalControls.appendChild(dragHandle);
  
  // 添加编辑控件
  const editControls = document.createElement('div');
  editControls.className = 'edit-controls';
  editControls.innerHTML = `
    <button class="edit-btn" onclick="editSection('${section.id}')">编辑</button>
    <button class="delete-btn" onclick="deleteSection('${section.id}')">删除</button>
  `;
  externalControls.appendChild(editControls);
  
  // 将外部控制面板添加到区域
  element.appendChild(externalControls);
  
  // 应用渐变背景
  if (section.gradientBackground && section.gradientBackground.enabled) {
    const gradient = section.gradientBackground;
    let gradientStyle = '';
    
    if (gradient.type === 'linear') {
      gradientStyle = `linear-gradient(${gradient.direction}, ${gradient.colors.join(', ')})`;
    } else if (gradient.type === 'radial') {
      gradientStyle = `radial-gradient(circle, ${gradient.colors.join(', ')})`;
    }
    
    element.style.background = gradientStyle;
  } else {
    // 如果没有渐变背景设置，应用透明背景
    element.style.background = 'transparent';
  }
  
  // 根据类型创建内容
  switch (section.type) {
    case 'hero':
      // 为hero区域设置初始高度为1670px
      element.style.setProperty('--hero-height', '1670px');
      element.innerHTML += `
        <div class="logo" onclick="handleLogoClick('${section.id}')" title="点击上传Logo">
          <img src="${section.logo}" alt="logo">
        </div>
        <h1 class="hero-title" style="text-align: ${section.titleAlign || 'center'}; font-size: ${section.titleFontSize || '105px'}; line-height: ${section.titleLineHeight || '1.1'}; margin-top: 50px;">${section.title}</h1>
        <p class="hero-subtitle" style="text-align: ${section.subtitleAlign || 'center'}; line-height: ${section.subtitleLineHeight || '1.2'}; font-size: ${section.subtitleFontSize || '48px'};">${section.subtitle}</p>
      `;
      break;
      
    case 'paragraph':
      // 为paragraph区域设置高度，优先使用sectionHeight，如果没有则使用默认值
      if (section.sectionHeight) {
        element.style.setProperty('--hero-height', section.sectionHeight + 'px');
      }
      
      // 为团队介绍区域添加居中对齐
      if (section.id === 'team-intro') {
        element.style.textAlign = 'center';
        element.innerHTML += `<div class="content-title" style="text-align: ${section.titleAlign || 'left'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'}; display: inline-block; width: calc(100% - ${section.contentMarginLeft || '0px'} - ${section.contentMarginRight || '0px'});"><div class="title-text-container">${section.title}</div></div>
          <div class="text" style="text-align: ${section.contentAlign || 'left'}; font-size: ${section.contentFontSize || '16px'}; line-height: ${section.contentLineHeight || '1.5'}; letter-spacing: ${section.contentLetterSpacing || '0px'}; word-spacing: ${section.contentWordSpacing || '0px'}; text-indent: ${section.contentTextIndent || '0px'}; margin-top: ${section.contentMarginTop || '0px'}; margin-bottom: ${section.contentMarginBottom || '0px'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'}; font-weight: ${section.contentFontWeight || 'normal'}; font-style: ${section.contentFontStyle || 'normal'}; text-decoration: ${section.contentTextDecoration || 'none'}; text-transform: ${section.contentTextTransform || 'none'}; display: inline-block; width: calc(100% - ${section.contentMarginLeft || '0px'} - ${section.contentMarginRight || '0px'});">${section.content}</div>
        ${section.id === 'qr-section' ? `<div class="qr-code ${section.qrCode ? 'has-image' : ''}" onclick="handleQRCodeClick('qr-section')" title="点击上传QR Code" style="--qr-vertical-position: ${section.qrVerticalPosition || 50}%; --qr-scale: ${(section.qrScale || 100) / 100};"><img src="${section.qrCode || ''}" alt="QR Code"></div>` : ''}
      `;
      } else {
        // 为团队介绍区域添加特殊的容器样式，让框整体居中并向内缩进40px
        if (section.id === 'team-intro') {
          element.innerHTML += `<div style="display: flex; flex-direction: column; align-items: center; padding: 0 40px;">
            <div class="content-title" style="text-align: ${section.titleAlign || 'left'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'}; width: calc(100% - 80px); max-width: calc(100% - 80px);"><div class="title-text-container">${section.title}</div></div>
            <div class="text" style="text-align: ${section.contentAlign || 'left'}; font-size: ${section.contentFontSize || '16px'}; line-height: ${section.contentLineHeight || '1.5'}; letter-spacing: ${section.contentLetterSpacing || '0px'}; word-spacing: ${section.contentWordSpacing || '0px'}; text-indent: ${section.contentTextIndent || '0px'}; margin-top: ${section.contentMarginTop || '0px'}; margin-bottom: ${section.contentMarginBottom || '0px'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'}; font-weight: ${section.contentFontWeight || 'normal'}; font-style: ${section.contentFontStyle || 'normal'}; text-decoration: ${section.contentTextDecoration || 'none'}; text-transform: ${section.contentTextTransform || 'none'}; width: calc(100% - 80px); max-width: calc(100% - 80px);">${section.content}</div>
          </div>`;
        } else {
          element.innerHTML += `<div class="content-title" style="text-align: ${section.titleAlign || 'left'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'};"><div class="title-text-container">${section.title}</div></div>
            <div class="text" style="text-align: ${section.contentAlign || 'left'}; font-size: ${section.contentFontSize || '16px'}; line-height: ${section.contentLineHeight || '1.5'}; letter-spacing: ${section.contentLetterSpacing || '0px'}; word-spacing: ${section.contentWordSpacing || '0px'}; text-indent: ${section.contentTextIndent || '0px'}; margin-top: ${section.contentMarginTop || '0px'}; margin-bottom: ${section.contentMarginBottom || '0px'}; margin-left: ${section.contentMarginLeft || '0px'}; margin-right: ${section.contentMarginRight || '0px'}; font-weight: ${section.contentFontWeight || 'normal'}; font-style: ${section.contentFontStyle || 'normal'}; text-decoration: ${section.contentTextDecoration || 'none'}; text-transform: ${section.contentTextTransform || 'none'};">${section.content}</div>
            ${section.id === 'qr-section' ? `<div class="qr-code ${section.qrCode ? 'has-image' : ''}" onclick="handleQRCodeClick('qr-section')" title="点击上传QR Code" style="--qr-vertical-position: ${section.qrVerticalPosition || 50}%; --qr-scale: ${(section.qrScale || 100) / 100};"><img src="${section.qrCode || ''}" alt="QR Code"></div>` : ''}
          `;
        }
      }
      break;
      
    case 'incentive':
      element.innerHTML += `<div class="content-title" style="text-align: ${section.titleAlign || 'center'}; width: ${section.titleBarWidth || 'auto'}; max-width: ${section.titleBarWidth || 'none'}; min-width: ${section.titleBarWidth || 'auto'}; padding-left: ${section.titlePaddingLeft || '16px'};"><div class="title-text-container">${section.title}</div></div>
        <div class="text" style="text-align: ${section.contentAlign || 'left'} !important; font-size: ${section.contentFontSize || '20px'} !important; line-height: ${section.contentLineHeight || '1.5'} !important; letter-spacing: ${section.contentLetterSpacing || '0px'} !important; word-spacing: ${section.contentWordSpacing || '0px'} !important; text-indent: ${section.contentTextIndent || '0px'} !important; margin-top: ${section.contentMarginTop || '0px'} !important; margin-bottom: ${section.contentMarginBottom || '0px'} !important; font-weight: ${section.contentFontWeight || 'normal'} !important; font-style: ${section.contentFontStyle || 'normal'} !important; text-decoration: ${section.contentTextDecoration || 'none'} !important; text-transform: ${section.contentTextTransform || 'none'} !important;">${section.content}</div>
        ${section.table ? createTable(section.table, section.tableStyle || 'default') : ''}
      `;
      break;
      

    case 'list':
      element.innerHTML += `<div class="content-title" style="text-align: ${section.titleAlign || 'center'}; width: ${section.titleBarWidth || 'auto'}; max-width: ${section.titleBarWidth || 'none'}; min-width: ${section.titleBarWidth || 'auto'}; padding-left: ${section.titlePaddingLeft || '16px'};"><div class="title-text-container">${section.title}</div></div>
        <div class="text job-list" style="text-align: ${section.contentAlign || 'left'} !important; font-size: ${section.contentFontSize || '20px'} !important; line-height: ${section.contentLineHeight || '1.5'} !important; letter-spacing: ${section.contentLetterSpacing || '0px'} !important; word-spacing: ${section.contentWordSpacing || '0px'} !important; text-indent: ${section.contentTextIndent || '0px'} !important; margin-top: ${section.contentMarginTop || '0px'} !important; margin-bottom: ${section.contentMarginBottom || '0px'} !important; font-weight: ${section.contentFontWeight || 'normal'} !important; font-style: ${section.contentFontStyle || 'normal'} !important; text-decoration: ${section.contentTextDecoration || 'none'} !important; text-transform: ${section.contentTextTransform || 'none'} !important;">${section.content}</div>
      `;
      break;
      

    case 'merged':
      // 简单合并：直接连接两个区域的内容，保持原有的CSS类和对齐功能
      if (section.originalSections && section.originalSections.length > 0) {
        // 检查第一个区域是否是Hero，如果是则应用Hero布局
        const firstSection = section.originalSections[0];
        if (firstSection.type === 'hero') {
          // 使用Hero布局，但不覆盖背景图片
          element.style.padding = '80px 40px 40px';
          element.style.textAlign = 'center';
          element.style.position = 'relative';
          // 只有在没有背景图片时才设置默认背景
          if (!section.backgroundImage) {
            element.style.background = 'linear-gradient(to bottom, #ffffff, #eaf4fc)';
          } else {
            console.log('合并区域有背景图片，不设置默认背景');
            // 确保背景图片样式不被覆盖
            element.style.backgroundImage = `url(${section.backgroundImage})`;
            element.style.backgroundSize = 'cover';
            element.style.backgroundPosition = 'center';
            element.style.backgroundRepeat = 'no-repeat';
            element.style.zIndex = '0'; // 背景图片在最底层
            console.log('合并区域背景图片样式已设置:', section.backgroundImage.substring(0, 50) + '...');
          }
        }
        
        section.originalSections.forEach((originalSection, index) => {
          // 直接使用原始区域的HTML结构，保持原有的CSS类
          let originalHTML = '';
          
          switch (originalSection.type) {
            case 'hero':
              originalHTML = `
                <div class="logo" onclick="handleMergedLogoClick('${section.id}', ${index})" title="点击上传Logo">
                  <img src="${originalSection.logo || ''}" alt="logo">
                </div>
                <h1 class="hero-title" style="text-align: ${originalSection.titleAlign || 'center'};">${originalSection.title || ''}</h1>
                <p class="hero-subtitle" style="text-align: ${originalSection.subtitleAlign || 'center'}; line-height: ${originalSection.subtitleLineHeight || '1.2'}; font-size: ${originalSection.subtitleFontSize || '48px'};">${originalSection.subtitle || ''}</p>
              `;
              break;
              
            case 'paragraph':
              originalHTML = `<div class="content-title" style="text-align: ${originalSection.titleAlign || 'left'}; padding-left: ${originalSection.titlePaddingLeft || '16px'};"><div class="title-text-container">${originalSection.title || ''}</div></div>
                <div class="text" style="text-align: ${originalSection.contentAlign || 'left'}; font-size: ${originalSection.contentFontSize || '16px'}; line-height: ${originalSection.contentLineHeight || '1.5'}; letter-spacing: ${originalSection.contentLetterSpacing || '0px'}; word-spacing: ${originalSection.contentWordSpacing || '0px'}; text-indent: ${originalSection.contentTextIndent || '0px'}; margin-top: ${originalSection.contentMarginTop || '0px'}; margin-bottom: ${originalSection.contentMarginBottom || '0px'}; font-weight: ${originalSection.contentFontWeight || 'normal'}; font-style: ${originalSection.contentFontStyle || 'normal'}; text-decoration: ${originalSection.contentTextDecoration || 'none'}; text-transform: ${originalSection.contentTextTransform || 'none'};">${originalSection.content || ''}</div>
              `;
              break;
              
            case 'incentive':
              originalHTML = `<div class="content-title" style="text-align: ${originalSection.titleAlign || 'center'}; padding-left: ${originalSection.titlePaddingLeft || '16px'};"><div class="title-text-container">${originalSection.title || ''}</div></div>
                <div class="text" style="text-align: ${originalSection.contentAlign || 'left'} !important; font-size: ${originalSection.contentFontSize || '20px'} !important; line-height: ${originalSection.contentLineHeight || '1.5'} !important; letter-spacing: ${originalSection.contentLetterSpacing || '0px'} !important; word-spacing: ${originalSection.contentWordSpacing || '0px'} !important; text-indent: ${originalSection.contentTextIndent || '0px'} !important; margin-top: ${originalSection.contentMarginTop || '0px'} !important; margin-bottom: ${originalSection.contentMarginBottom || '0px'} !important; font-weight: ${originalSection.contentFontWeight || 'normal'} !important; font-style: ${originalSection.contentFontStyle || 'normal'} !important; text-decoration: ${originalSection.contentTextDecoration || 'none'} !important; text-transform: ${originalSection.contentTextTransform || 'none'} !important;">${originalSection.content || ''}</div>
                ${originalSection.table ? createTable(originalSection.table, originalSection.tableStyle || 'default') : ''}
              `;
              break;
              

            case 'list':
              originalHTML = `<div class="content-title" style="text-align: ${originalSection.titleAlign || 'center'}; padding-left: ${originalSection.titlePaddingLeft || '16px'};"><div class="title-text-container">${originalSection.title || ''}</div></div>
                <div class="text job-list" style="text-align: ${originalSection.contentAlign || 'left'} !important; font-size: ${originalSection.contentFontSize || '20px'} !important; line-height: ${originalSection.contentLineHeight || '1.5'} !important; letter-spacing: ${originalSection.contentLetterSpacing || '0px'} !important; word-spacing: ${originalSection.contentWordSpacing || '0px'} !important; text-indent: ${originalSection.contentTextIndent || '0px'} !important; margin-top: ${originalSection.contentMarginTop || '0px'} !important; margin-bottom: ${originalSection.contentMarginBottom || '0px'} !important; font-weight: ${originalSection.contentFontWeight || 'normal'} !important; font-style: ${originalSection.contentFontStyle || 'normal'} !important; text-decoration: ${originalSection.contentTextDecoration || 'none'} !important; text-transform: ${originalSection.contentTextTransform || 'none'} !important;">${originalSection.content || ''}</div>
              `;
              break;
              

            default:
              originalHTML = `
                <div class="section-title-bar" style="text-align: ${originalSection.titleAlign || 'center'};">${originalSection.title || ''}</div>
                <div class="text" style="text-align: ${originalSection.contentAlign || 'left'}; font-size: ${originalSection.contentFontSize || '20px'}; line-height: ${originalSection.contentLineHeight || '1.5'}; letter-spacing: ${originalSection.contentLetterSpacing || '0px'}; word-spacing: ${originalSection.contentWordSpacing || '0px'}; text-indent: ${originalSection.contentTextIndent || '0px'}; margin-top: ${originalSection.contentMarginTop || '0px'}; margin-bottom: ${originalSection.contentMarginBottom || '0px'}; font-weight: ${originalSection.contentFontWeight || 'normal'}; font-style: ${originalSection.contentFontStyle || 'normal'}; text-decoration: ${originalSection.contentTextDecoration || 'none'}; text-transform: ${originalSection.contentTextTransform || 'none'};">${originalSection.content || ''}</div>
              `;
          }
          
          element.innerHTML += originalHTML;
        });
        
        // 确保合并区域的样式正确应用
        if (section.backgroundImage || section.backgroundColor) {
          console.log('合并区域渲染完成，应用样式:', section.id);
          setTimeout(() => {
            applySectionStyles(section.id);
          }, 100);
        }
      }
      break;
  }
  
  // 添加内容图片功能
  if (section.contentImages && section.contentImages.length > 0) {
    section.contentImages.forEach((imageData, index) => {
      const imageElement = createContentImageElement(imageData, section.id, index);
      // 根据图片位置插入到合适的位置
      insertContentImage(element, imageElement, imageData.position);
    });
  }
  
  // 为每个区域添加裁切手柄，允许调整区域高度
  setTimeout(() => {
    addCropHandle(section.id);
  }, 100);
  
  return element;
}

// 添加区域
function addSection(type) {
  sectionCounter++;
  const newSection = {
    id: `section-${sectionCounter}`,
    type: type,
    title: '新标题',
    content: '新内容',
    backgroundColor: 'transparent'
  };
  
  if (type === 'hero') {
    newSection.subtitle = '副标题';
    newSection.logo = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlZWVlZWUiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+TG9nbzwvdGV4dD48L3N2Zz4=';
    newSection.logoSize = 50; // 默认中等尺寸

  } else if (type === 'incentive') {
    // 为激励区域添加默认表格和样式
    newSection.table = [
      ['项目', '内容'],
      ['示例1', '内容1'],
      ['示例2', '内容2']
    ];
    newSection.tableStyle = 'default';
  }
  
  contentSections.push(newSection);
  renderContent();
  updateContentStats();
  setupDragAndDrop();
}

// 编辑区域
function editSection(sectionId) {
  // 检查编辑模式
  if (!checkEditModeForSection(sectionId)) {
    return;
  }
  
  console.log('编辑区域:', sectionId);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.error('找不到区域:', sectionId);
    return;
  }
  
  currentEditingElement = section;
  
  // 找到对应的DOM元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.error('找不到DOM元素:', sectionId);
    return;
  }
  
  // 开始内联编辑
  startInlineEdit(sectionElement, section);
}

// 开始内联编辑
function startInlineEdit(sectionElement, section) {
  // 清除其他区域的编辑状态
  clearInlineEdit();
  
  // 显示功能面板
  showSectionToolbar(section.id);
  
  // 根据区域类型创建实时编辑
  if (section.type === 'hero') {
    createHeroRealTimeEdit(sectionElement, section);
  } else {
    createSectionRealTimeEdit(sectionElement, section);
  }
  
  // 确保表格编辑状态正确恢复
  if (section.type === 'incentive' && section.table) {
    const table = sectionElement.querySelector('.table');
    if (table) {
      makeTableEditable(table, section);
    }
  }
}

// 创建Hero区域的实时编辑
function createHeroRealTimeEdit(sectionElement, section) {
  const title = sectionElement.querySelector('.hero-title');
  const subtitle = sectionElement.querySelector('.hero-subtitle');
  
  if (title) {
    title.contentEditable = true;
    title.addEventListener('input', function() {
      section.title = this.innerHTML;
    });
    title.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    
    // 添加标题编辑提示
    title.setAttribute('data-placeholder', '点击编辑主标题');
  }
  
  if (subtitle) {
    subtitle.contentEditable = true;
    subtitle.addEventListener('input', function() {
      section.subtitle = this.innerHTML;
    });
    subtitle.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    
    // 添加副标题编辑提示
    subtitle.setAttribute('data-placeholder', '点击编辑副标题');
  }
  
  // 更新编辑控件
  const editControls = sectionElement.querySelector('.edit-controls');
  if (editControls) {
    editControls.innerHTML = `
      <button class="edit-btn" onclick="finishEdit('${section.id}')">完成</button>
      <button class="delete-btn" onclick="deleteSection('${section.id}')">删除</button>
    `;
  }
}

// 创建普通区域的实时编辑
function createSectionRealTimeEdit(sectionElement, section) {
  const contentTitle = sectionElement.querySelector('.content-title');
  const text = sectionElement.querySelector('.text');
  const sectionTitleBar = sectionElement.querySelector('.section-title-bar');
  const table = sectionElement.querySelector('.table');
  
  if (contentTitle) {
    contentTitle.contentEditable = true;
    contentTitle.addEventListener('input', function() {
      section.title = this.innerHTML;
      // 保持样式设置
      applySectionStyles(section.id);
      // 保持样式设置
      applySectionStyles(section.id);
    });
    contentTitle.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    
    // 添加双击全选功能
    contentTitle.addEventListener('dblclick', function(e) {
      e.preventDefault();
      const range = document.createRange();
      range.selectNodeContents(this);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    });
    
    // 添加Ctrl+A全选功能
    contentTitle.addEventListener('keydown', function(e) {
      if (e.ctrlKey && e.key === 'a') {
        e.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(this);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    
    // 处理粘贴事件，保持样式
    contentTitle.addEventListener('paste', function(e) {
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      
      // 获取当前选区
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        // 删除选中的内容
        range.deleteContents();
        // 插入纯文本
        range.insertNode(document.createTextNode(text));
        // 将光标移动到文本末尾
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        // 如果没有选区，直接替换整个内容
        this.textContent = text;
      }
      
      // 触发input事件以更新section数据
      this.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 粘贴后重新应用样式
      setTimeout(() => applySectionStyles(section.id), 10);
    });
    
    // 添加标题编辑提示
    contentTitle.setAttribute('data-placeholder', '点击编辑标题');
  }
  
  // 处理所有文本元素，包括复制的内容框
  const allTextElements = sectionElement.querySelectorAll('.text');
  allTextElements.forEach((textElement, index) => {
    textElement.contentEditable = true;
    textElement.addEventListener('input', function() {
      // 如果是第一个文本元素，更新section.content
      if (index === 0) {
      section.content = this.innerHTML;
      }
      // 对于复制的内容框，可以在这里保存到其他地方
      console.log('文本内容已更新:', this.textContent);
      
      // 保持样式设置
      applySectionStyles(section.id);
    });
    textElement.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    
    // 添加双击全选功能
    textElement.addEventListener('dblclick', function(e) {
      e.preventDefault();
      const range = document.createRange();
      range.selectNodeContents(this);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    });
    
    // 添加Ctrl+A全选功能
    textElement.addEventListener('keydown', function(e) {
      if (e.ctrlKey && e.key === 'a') {
        e.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(this);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    
    // 处理粘贴事件，保持样式
    textElement.addEventListener('paste', function(e) {
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      
      // 获取当前选区
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        // 删除选中的内容
        range.deleteContents();
        // 插入纯文本
        range.insertNode(document.createTextNode(text));
        // 将光标移动到文本末尾
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        // 如果没有选区，直接替换整个内容
        this.textContent = text;
      }
      
      // 触发input事件以更新section数据
      this.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 粘贴后重新应用样式
      setTimeout(() => applySectionStyles(section.id), 10);
    });
    
    // 添加内容编辑提示
    textElement.setAttribute('data-placeholder', '点击编辑内容');
  });
  
  if (sectionTitleBar) {
    // 检查是否已经有独立的文本容器
    let titleTextContainer = sectionTitleBar.querySelector('.title-text-container');
    
    if (!titleTextContainer) {
      // 创建独立的文本容器
      titleTextContainer = document.createElement('div');
      titleTextContainer.className = 'title-text-container';
      titleTextContainer.style.cssText = `
        display: inline-block;
        min-width: 1px;
        outline: none;
        word-wrap: break-word;
        white-space: pre-wrap;
      `;
      
      // 将原有内容移动到新容器（排除按钮）
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = sectionTitleBar.innerHTML;
      
      // 移除所有按钮，只保留文本内容
      const buttons = tempDiv.querySelectorAll('button');
      buttons.forEach(button => button.remove());
      
      titleTextContainer.innerHTML = tempDiv.innerHTML;
      sectionTitleBar.innerHTML = '';
      sectionTitleBar.appendChild(titleTextContainer);
    }
    
    // 设置文本容器为可编辑，而不是整个标题栏
    titleTextContainer.contentEditable = true;
    titleTextContainer.addEventListener('input', function() {
      section.title = this.innerHTML;
      // 保持样式设置
      applySectionStyles(section.id);
    });
    titleTextContainer.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    
    // 添加双击全选功能
    titleTextContainer.addEventListener('dblclick', function(e) {
      e.preventDefault();
      const range = document.createRange();
      range.selectNodeContents(this);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    });
    
    // 添加Ctrl+A全选功能
    titleTextContainer.addEventListener('keydown', function(e) {
      if (e.ctrlKey && e.key === 'a') {
        e.preventDefault();
        const range = document.createRange();
        range.selectNodeContents(this);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    
    // 处理粘贴事件，保持样式
    titleTextContainer.addEventListener('paste', function(e) {
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      
      // 获取当前选区
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        // 删除选中的内容
        range.deleteContents();
        // 插入纯文本
        range.insertNode(document.createTextNode(text));
        // 将光标移动到文本末尾
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      } else {
        // 如果没有选区，直接替换整个内容
        this.textContent = text;
      }
      
      // 触发input事件以更新section数据
      this.dispatchEvent(new Event('input', { bubbles: true }));
      
      // 粘贴后重新应用样式
      setTimeout(() => applySectionStyles(section.id), 10);
    });
    
    // 添加标题栏编辑提示
    titleTextContainer.setAttribute('data-placeholder', '点击编辑标题');
  }
  
  // 为所有圆角矩形元素添加可编辑功能
  makeRoundedElementsEditable(sectionElement, section);
  
  // 为标题栏添加背景编辑功能
  if (section.type === 'merged') {
    // 合并区域：为所有文字元素添加编辑功能
    makeMergedSectionTextEditable(sectionElement, section);
  } else {
    // 普通区域：为标题栏添加背景编辑功能
    makeTitleBarEditable(sectionElement, section);
  }
  
  // 处理表格编辑
  if (table && section.table) {
    makeTableEditable(table, section);
  }
  
  // 更新编辑控件
  const editControls = sectionElement.querySelector('.edit-controls');
  if (editControls) {
    editControls.innerHTML = `
      <button class="edit-btn" onclick="finishEdit('${section.id}')">完成</button>
      <button class="delete-btn" onclick="deleteSection('${section.id}')">删除</button>
    `;
  }
}

// 为标题栏添加背景编辑功能
function makeTitleBarEditable(sectionElement, section) {
  console.log('makeTitleBarEditable 被调用:', section.id);
  
  const titleBar = sectionElement.querySelector('.section-title-bar');
  const contentTitle = sectionElement.querySelector('.content-title');
  
  console.log('找到的标题栏元素:', titleBar ? 'section-title-bar' : '无', contentTitle ? 'content-title' : '无');
  
  if (titleBar) {
    // 为标题栏添加背景编辑按钮
    addTitleBarBackgroundEditor(titleBar, section);
  }
  
  if (contentTitle) {
    // 为内容标题添加背景编辑按钮
    addTitleBarBackgroundEditor(contentTitle, section);
  }
}

// 标题样式编辑器 - 现在已集成在工具栏中，这个函数保留用于兼容性
function openSectionTitleStyleEditor(sectionId) {
  console.log('标题样式编辑器现在已集成在工具栏中:', sectionId);
  // 由于样式控件现在直接集成在工具栏中，不再需要弹出面板
  // 这个函数保留用于兼容性，但不执行任何操作
}

// 保留原有的添加标题栏背景编辑器函数，但移除hover机制
function addTitleBarBackgroundEditor(titleElement, section) {
  console.log('addTitleBarBackgroundEditor 被调用 (仅设置保护):', section.id, '标题文本:', titleElement.textContent);
  
  // 仅设置宽度保护，不添加hover编辑按钮
  const originalWidth = titleElement.offsetWidth;
  if (originalWidth > 0) {
    titleElement.style.minWidth = originalWidth + 'px';
    titleElement.setAttribute('data-original-width', originalWidth);
    console.log('为标题元素设置宽度保护:', originalWidth + 'px');
  }
}

// 打开标题栏背景编辑器
function openTitleBarBackgroundEditor(titleElement, section) {
  // 移除已存在的编辑器
  const existingEditor = document.querySelector('.title-bar-inline-editor');
  if (existingEditor) {
    existingEditor.remove();
  }
  
  // 创建内联编辑面板
  const editorPanel = document.createElement('div');
  editorPanel.className = 'title-bar-inline-editor';
  editorPanel.setAttribute('data-section-id', section.id);
  editorPanel.innerHTML = createTitleBarInlineEditorHTML(titleElement, section);
  
  // 延迟定位，确保DOM完全渲染
  setTimeout(() => {
    positionTitleBarEditor(editorPanel, titleElement, section);
  }, 10);
}

// 专门的编辑器定位函数
function positionTitleBarEditor(editorPanel, titleElement, section) {
  // 智能定位编辑器，避免遮挡
  const titleRect = titleElement.getBoundingClientRect();
  const canvasElement = document.getElementById('canvas');
  const canvasRect = canvasElement.getBoundingClientRect();
  
  console.log('调试定位信息:', {
    titleRect: titleRect,
    canvasRect: canvasRect,
    scrollX: window.pageXOffset,
    scrollY: window.pageYOffset
  });
  
  // 计算编辑器尺寸
  const editorWidth = 350;
  const editorHeight = 400;
  
  // 获取视口尺寸
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // 计算各种位置选项
  const positions = [
    // 右侧位置
    {
      left: titleRect.right + 20,
      top: titleRect.top,
      name: 'right'
    },
    // 左侧位置
    {
      left: titleRect.left - editorWidth - 20,
      top: titleRect.top,
      name: 'left'
    },
    // 下方位置
    {
      left: titleRect.left,
      top: titleRect.bottom + 20,
      name: 'bottom'
    },
    // 上方位置
    {
      left: titleRect.left,
      top: titleRect.top - editorHeight - 20,
      name: 'top'
    },
    // 右上角位置
    {
      left: titleRect.right + 20,
      top: titleRect.top - editorHeight / 2,
      name: 'top-right'
    },
    // 左上角位置
    {
      left: titleRect.left - editorWidth - 20,
      top: titleRect.top - editorHeight / 2,
      name: 'top-left'
    }
  ];
  
  // 找到最佳位置
  let bestPosition = null;
  let bestScore = -1;
  
  positions.forEach(pos => {
    // 检查是否在画布范围内
    const inCanvas = pos.left >= canvasRect.left + 20 && 
                    pos.left + editorWidth <= canvasRect.right - 20 &&
                    pos.top >= canvasRect.top + 20 && 
                    pos.top + editorHeight <= canvasRect.bottom - 20;
    
    if (!inCanvas) return;
    
    // 计算位置得分（优先选择不遮挡标题的位置）
    let score = 0;
    
    // 基础分数
    if (pos.name === 'right') score += 100;
    else if (pos.name === 'left') score += 90;
    else if (pos.name === 'bottom') score += 80;
    else if (pos.name === 'top') score += 70;
    else if (pos.name === 'top-right') score += 60;
    else if (pos.name === 'top-left') score += 50;
    
    // 检查是否遮挡标题
    const titleCenterX = titleRect.left + titleRect.width / 2;
    const titleCenterY = titleRect.top + titleRect.height / 2;
    const editorCenterX = pos.left + editorWidth / 2;
    const editorCenterY = pos.top + editorHeight / 2;
    
    const distance = Math.sqrt(
      Math.pow(titleCenterX - editorCenterX, 2) + 
      Math.pow(titleCenterY - editorCenterY, 2)
    );
    
    // 距离越远，分数越高（避免遮挡）
    score += distance / 10;
    
    if (score > bestScore) {
      bestScore = score;
      bestPosition = pos;
    }
  });
  
  // 如果没有找到合适的位置，使用默认位置（画布右上角）
  if (!bestPosition) {
    bestPosition = {
      left: canvasRect.right - editorWidth - 20,
      top: canvasRect.top + 20
    };
  }
  
  let left = bestPosition.left;
  let top = bestPosition.top;
  
  // 修正滚动偏移
  const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  
  // 计算相对于canvas的位置，考虑滚动偏移
  const finalLeft = left - canvasRect.left;
  const finalTop = top - canvasRect.top;
  
  console.log('最终定位计算:', {
    left: left,
    top: top,
    canvasLeft: canvasRect.left,
    canvasTop: canvasRect.top,
    finalLeft: finalLeft,
    finalTop: finalTop,
    bestPosition: bestPosition
  });
  
  editorPanel.style.cssText = `
    position: absolute;
    left: ${finalLeft}px;
    top: ${finalTop}px;
    width: ${editorWidth}px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    z-index: 1000;
    border: 1px solid #e9ecef;
    backdrop-filter: blur(10px);
  `;
  
  // 添加到画布中
  canvasElement.appendChild(editorPanel);
  
  // 绑定事件
  bindTitleBarInlineEditorEvents(editorPanel, titleElement, section);
  
  // 添加拖拽功能
  makeEditorDraggable(editorPanel, canvasElement);
  
  // 添加关闭按钮的点击外部关闭功能
  setTimeout(() => {
    document.addEventListener('click', function closeEditor(e) {
      if (!editorPanel.contains(e.target) && !titleElement.contains(e.target)) {
        editorPanel.remove();
        document.removeEventListener('click', closeEditor);
      }
    });
  }, 100);
}

// 创建标题栏内联编辑器HTML
function createTitleBarInlineEditorHTML(titleElement, section) {
  const isContentTitle = titleElement.classList.contains('content-title');
  const currentStyle = getTitleBarCurrentStyle(titleElement);
  
  return `
    <div class="inline-editor-header">
      <h4>实时编辑 <span class="drag-hint">(拖拽移动)</span></h4>
      <div class="header-actions">
        <button class="position-btn" onclick="moveEditorToPosition('top-right')" title="移动到右上角">↗️</button>
        <button class="position-btn" onclick="moveEditorToPosition('top-left')" title="移动到左上角">↖️</button>
        <button class="position-btn" onclick="moveEditorToPosition('bottom-right')" title="移动到右下角">↘️</button>
        <button class="position-btn" onclick="moveEditorToPosition('bottom-left')" title="移动到左下角">↙️</button>
        <button class="close-btn" onclick="closeTitleBarInlineEditor()">×</button>
      </div>
    </div>
    
    <div class="inline-editor-content">
      <div class="style-preview">
        <div class="preview-title">实时预览 <span class="realtime-hint">(调整即时生效)</span></div>
        <div class="preview-area" id="titleBarPreview">
          <div class="preview-text">标题文字</div>
        </div>
      </div>
      
      <div class="style-options">
        <div class="option-group">
          <label>样式</label>
          <select id="titleBarStyle" onchange="updateTitleBarStyle()">
            <option value="default" ${currentStyle.type === 'default' ? 'selected' : ''}>默认</option>
            <option value="gradient" ${currentStyle.type === 'gradient' ? 'selected' : ''}>渐变</option>
            <option value="border-left" ${currentStyle.type === 'border-left' ? 'selected' : ''}>左边框</option>
            <option value="border-bottom" ${currentStyle.type === 'border-bottom' ? 'selected' : ''}>下边框</option>
            <option value="rounded" ${currentStyle.type === 'rounded' ? 'selected' : ''}>圆角</option>
            <option value="shadow" ${currentStyle.type === 'shadow' ? 'selected' : ''}>阴影</option>

            <option value="arrow-left" ${currentStyle.type === 'arrow-left' ? 'selected' : ''}>左箭头</option>
            <option value="arrow-right" ${currentStyle.type === 'arrow-right' ? 'selected' : ''}>右箭头</option>
            <option value="arrow-both" ${currentStyle.type === 'arrow-both' ? 'selected' : ''}>双箭头</option>
            <option value="underline-fancy" ${currentStyle.type === 'underline-fancy' ? 'selected' : ''}>装饰线</option>
    
            <option value="border-dashed" ${currentStyle.type === 'border-dashed' ? 'selected' : ''}>虚线</option>
            <option value="border-dotted" ${currentStyle.type === 'border-dotted' ? 'selected' : ''}>点线</option>

            <option value="custom" ${currentStyle.type === 'custom' ? 'selected' : ''}>自定义</option>
          </select>
        </div>
        
        <div class="option-group" id="colorOptions" style="display: ${['gradient', 'shadow', 'pattern', 'underline-fancy', 'border-dashed', 'border-dotted', 'border-left', 'border-bottom', 'rounded'].includes(currentStyle.type) ? 'block' : 'none'};">
          <label>主色</label>
          <input type="color" id="primaryColor" value="${currentStyle.primaryColor || '#4a8df8'}" onchange="updateTitleBarStyle()">
        </div>
        
        <div class="option-group" id="secondaryColorOptions" style="display: ${['gradient'].includes(currentStyle.type) ? 'block' : 'none'};">
          <label>次色</label>
          <input type="color" id="secondaryColor" value="${currentStyle.secondaryColor || '#8cb6f8'}" onchange="updateTitleBarStyle()">
        </div>
        
        <div class="option-group">
          <label>文字色</label>
          <input type="color" id="textColor" value="${currentStyle.textColor || '#000000'}" onchange="updateTitleBarStyle()">
        </div>
        
        <div class="option-group">
          <label>圆角</label>
          <input type="range" id="borderRadius" min="0" max="50" value="${currentStyle.borderRadius || 0}" onchange="updateTitleBarStyle()">
          <span id="borderRadiusValue">${currentStyle.borderRadius || 0}px</span>
        </div>
        
        <div class="option-group">
          <label>内边距</label>
          <input type="range" id="padding" min="5" max="50" value="${currentStyle.padding || 10}" onchange="updateTitleBarStyle()">
          <span id="paddingValue">${currentStyle.padding || 10}px</span>
        </div>
        
        <div class="option-group">
          <label>字体</label>
          <input type="range" id="fontSize" min="16" max="48" value="${currentStyle.fontSize || 26}" onchange="updateTitleBarStyle()">
          <span id="fontSizeValue">${currentStyle.fontSize || 26}px</span>
        </div>
        
        <div class="option-group">
          <label>宽度</label>
          <select id="widthType" onchange="updateTitleBarStyle()">
            <option value="" ${!currentStyle.widthType ? 'selected' : ''}>保持原有尺寸</option>
            <option value="auto" ${currentStyle.widthType === 'auto' ? 'selected' : ''}>跟随字体宽度</option>
            <option value="fixed" ${currentStyle.widthType === 'fixed' ? 'selected' : ''}>固定宽度</option>
            <option value="percentage" ${currentStyle.widthType === 'percentage' ? 'selected' : ''}>百分比宽度</option>
            <option value="max-width" ${currentStyle.widthType === 'max-width' ? 'selected' : ''}>最大宽度</option>
          </select>
        </div>
        
        <div class="option-group" id="widthValueGroup" style="display: ${currentStyle.widthType && currentStyle.widthType !== 'auto' && currentStyle.widthType !== '' ? 'block' : 'none'};">
          <label>宽度值</label>
          <input type="range" id="widthValue" min="50" max="800" value="${currentStyle.widthValue || 300}" onchange="updateTitleBarStyle()">
          <span id="widthValueDisplay">${currentStyle.widthValue || 300}${currentStyle.widthType === 'percentage' ? '%' : 'px'}</span>
        </div>
        
        <div class="option-group" id="autoWidthInfo" style="display: ${currentStyle.widthType === 'auto' ? 'block' : 'none'};">
          <label>当前字体宽度</label>
          <div class="auto-width-display">
            <span id="currentFontWidth">计算中...</span>
            <button type="button" onclick="recalculateFontWidth()" style="margin-left: 10px; padding: 2px 6px; font-size: 10px; background: #4a8df8; color: white; border: none; border-radius: 3px; cursor: pointer;">刷新</button>
          </div>
        </div>
      </div>
      
      <div class="inline-editor-actions">
        <button class="reset-btn" onclick="resetTitleBarStyle()">重置</button>
      </div>
    </div>
  `;
}

// 获取标题栏当前样式
function getTitleBarCurrentStyle(titleElement) {
  const computedStyle = window.getComputedStyle(titleElement);
  
  // 分析当前样式类型
  let type = 'default';
  if (titleElement.classList.contains('content-title')) {
    type = 'border-left';
  } else if (titleElement.classList.contains('section-title-bar')) {
    type = 'gradient';
  }
  

  

  
  // 获取当前section的保存样式
  const sectionId = titleElement.closest('[data-id]')?.getAttribute('data-id');
  const section = contentSections.find(s => s.id === sectionId);
  const savedStyle = section?.titleBarStyle;
  
  // 分析宽度设置 - 优先使用section中保存的宽度
  let widthType = '';  // 使用空字符串表示保持原有尺寸
  let widthValue = 300;
  
  // 优先使用section中保存的宽度设置
  if (section && section.titleBarWidth) {
    widthType = 'fixed';
    widthValue = section.titleBarWidth;
  } else if (savedStyle && savedStyle.widthType) {
    // 如果有保存的样式设置，使用保存的设置
    widthType = savedStyle.widthType;
    widthValue = savedStyle.widthValue || 300;
  } else {
    // 没有保存的设置，保持原有尺寸
    widthType = '';
    widthValue = 300;
  }
  
  // 获取合适的默认文字颜色
  let defaultTextColor = '#000000'; // 统一使用黑色文字
  if (titleElement.classList.contains('section-title-bar')) {
    defaultTextColor = '#000000'; // section-title-bar 也使用黑色文字
  } else if (titleElement.classList.contains('content-title')) {
    defaultTextColor = '#000000'; // content-title 使用黑色文字
  }
  

  
  return {
    type: savedStyle?.type || type,
    primaryColor: savedStyle?.primaryColor || '#4a8df8',
    secondaryColor: savedStyle?.secondaryColor || '#8cb6f8',
    textColor: savedStyle?.textColor || defaultTextColor,
    borderRadius: savedStyle?.borderRadius || parseInt(computedStyle.borderRadius) || 0,
    padding: savedStyle?.padding || null, // 不使用默认值，保持原有尺寸
    fontSize: savedStyle?.fontSize || null, // 不使用默认值，保持原有尺寸
    widthType: savedStyle?.widthType || widthType,
    widthValue: savedStyle?.widthValue || widthValue
  };
}


function applyTitleBarStyleRealTime(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, widthType, widthValue) {
  console.log('开始应用标题栏样式:', { styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, widthType, widthValue });
  
  // 获取当前编辑的section
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.error('找不到编辑面板');
    return;
  }
  
  const sectionId = editorPanel.getAttribute('data-section-id');
  console.log('编辑的section ID:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.error('找不到对应的section:', sectionId);
    return;
  }
  
  // 保存样式到section数据
  if (!section.titleBarStyle) {
    section.titleBarStyle = {};
  }
  
  // 保存原有的宽度设置，避免覆盖用户未更改的设置
  const originalWidthType = section.titleBarStyle.widthType;
  const originalWidthValue = section.titleBarStyle.widthValue;
  
  section.titleBarStyle = {
    type: styleType,
    primaryColor: primaryColor,
    secondaryColor: secondaryColor,
    textColor: textColor,
    borderRadius: parseInt(borderRadius),
    padding: parseInt(padding),
    fontSize: parseInt(fontSize),
    // 处理宽度设置：空字符串表示保持原有尺寸，null/undefined也是
    widthType: widthType === '' ? null : (widthType || originalWidthType),
    widthValue: widthType === '' ? null : (parseInt(widthValue) || originalWidthValue)
  };
  
  // 应用样式到实际元素
  applyTitleBarStyleToElement(section);
  
  console.log('样式应用完成');
}

// 应用标题栏样式到元素
function applyTitleBarStyleToElement(section) {
  console.log('开始应用样式到元素:', section.id);
  
  const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
  if (!sectionElement) {
    console.error('找不到section元素:', section.id);
    return;
  }
  
  if (!section.titleBarStyle) {
    console.error('section没有titleBarStyle:', section.id);
    return;
  }
  
  // 确保section是全局变量中的section
  const globalSection = contentSections.find(s => s.id === section.id);
  if (!globalSection) {
    console.error('找不到全局section:', section.id);
    return;
  }
  
  const style = globalSection.titleBarStyle;
  console.log('应用的样式:', style);
  
  const titleBar = sectionElement.querySelector('.section-title-bar');
  const contentTitle = sectionElement.querySelector('.content-title');
  
  console.log('找到的元素:', { titleBar: !!titleBar, contentTitle: !!contentTitle });
  
  const targetElement = titleBar || contentTitle;
  if (!targetElement) {
    console.error('找不到目标元素');
    return;
  }
  
  // ✨ 强制保存原始宽度信息，防止任何样式应用导致的尺寸变化
  const originalWidth = targetElement.offsetWidth;
  const originalClientWidth = targetElement.clientWidth;
  const originalComputedStyle = window.getComputedStyle(targetElement);
  const originalMinWidth = originalComputedStyle.minWidth;
  
  console.log('保存原始宽度信息:', {
    offsetWidth: originalWidth,
    clientWidth: originalClientWidth,
    minWidth: originalMinWidth,
    computedWidth: originalComputedStyle.width
  });
  
  // 应用基础样式 - 只有当用户明确设置了样式时才应用影响高度的属性
  if (style.fontSize && style.fontSize !== null && style.fontSize !== 26) {
    targetElement.style.fontSize = style.fontSize + 'px';
  }
  targetElement.style.color = style.textColor;
  
  // 只有当用户明确设置了内边距时才应用
  if (style.padding && style.padding !== null && style.padding !== 10) {
    targetElement.style.padding = style.padding + 'px 24px';
  }
  
  targetElement.style.borderRadius = style.borderRadius + 'px';
  targetElement.style.textShadow = 'none';
  targetElement.style.boxShadow = 'none';
  
  // 智能调整行高以适应新字号 - 只有当字体大小改变时才调整
  if (window.textLineBreakManager && style.fontSize && style.fontSize !== 26) {
    window.textLineBreakManager.adjustLineHeightByFontSize(targetElement, style.fontSize);
  }
  

  
  // ✨ 宽度处理：优先使用section中保存的titleBarWidth，然后检查样式设置
  const hasExplicitWidthSetting = style.widthType && 
                                  style.widthType !== null && 
                                  style.widthType !== '' && 
                                  style.widthType !== undefined;
  
  // 检查section中是否有通过滑块设置的宽度
  const hasSliderWidth = section.titleBarWidth && section.titleBarWidth > 0;
  
  console.log('宽度处理状态:', {
    widthType: style.widthType,
    hasExplicitWidthSetting: hasExplicitWidthSetting,
    hasSliderWidth: hasSliderWidth,
    sliderWidth: section.titleBarWidth,
    原始宽度: originalWidth
  });
  
  // 优先使用滑块设置的宽度
  if (hasSliderWidth) {
    console.log('应用滑块设置的宽度:', section.titleBarWidth + 'px');
    targetElement.style.width = section.titleBarWidth + 'px';
    targetElement.style.maxWidth = section.titleBarWidth + 'px';
    targetElement.style.minWidth = section.titleBarWidth + 'px';
  } else if (hasExplicitWidthSetting) {
    console.log('应用样式设置的宽度:', style.widthType);
    
    if (style.widthType === 'auto') {
      // 计算字体宽度并应用
      const titleText = section.title || targetElement.textContent || '标题文字';
      if (window.calculateFontWidth) {
        const fontWidth = window.calculateFontWidth(titleText, style.fontSize, 'Arial');
        const totalWidth = fontWidth + (style.padding * 2);
        
        targetElement.style.width = `${totalWidth}px`;
        targetElement.style.minWidth = `${totalWidth}px`;
        targetElement.style.maxWidth = `${totalWidth}px`;
        
        console.log(`自动宽度模式: 字体宽度=${fontWidth}px, 总宽度=${totalWidth}px`);
      }
    } else if (style.widthType === 'fixed') {
      targetElement.style.width = style.widthValue + 'px';
      targetElement.style.minWidth = 'auto';
      targetElement.style.maxWidth = 'none';
      console.log(`固定宽度模式: ${style.widthValue}px`);
    } else if (style.widthType === 'percentage') {
      targetElement.style.width = style.widthValue + '%';
      targetElement.style.minWidth = 'auto';
      targetElement.style.maxWidth = 'none';
      console.log(`百分比宽度模式: ${style.widthValue}%`);
    } else if (style.widthType === 'max-width') {
      targetElement.style.width = 'auto';
      targetElement.style.minWidth = 'auto';
      targetElement.style.maxWidth = style.widthValue + 'px';
      console.log(`最大宽度模式: ${style.widthValue}px`);
    }
  } else {
    // 用户没有设置宽度，完全不修改任何宽度相关样式
    console.log('用户未设置宽度，保持原有尺寸不变');
  }
  
  // 清除之前的CSS变量
  targetElement.style.removeProperty('--arrow-left');
  targetElement.style.removeProperty('--arrow-right');
  targetElement.style.removeProperty('--arrow-both');
  targetElement.style.removeProperty('--arrow-color');
  targetElement.style.removeProperty('--underline-fancy');

  

  
  // 应用背景样式
  switch (style.type) {
    case 'default':
      targetElement.style.background = 'none';
      targetElement.style.border = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'gradient':
      targetElement.style.background = `linear-gradient(to right, ${style.primaryColor}, ${style.secondaryColor})`;
      targetElement.style.border = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'border-left':
      targetElement.style.background = 'none';
      targetElement.style.border = `6px solid ${style.primaryColor}`;
      targetElement.style.borderTop = 'none';
      targetElement.style.borderRight = 'none';
      targetElement.style.borderBottom = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'border-bottom':
      targetElement.style.background = 'none';
      targetElement.style.border = `3px solid ${style.primaryColor}`;
      targetElement.style.borderTop = 'none';
      targetElement.style.borderLeft = 'none';
      targetElement.style.borderRight = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'rounded':
      targetElement.style.background = style.primaryColor;
      targetElement.style.border = 'none';
      targetElement.style.borderRadius = '24px';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'shadow':
      targetElement.style.background = style.primaryColor;
      targetElement.style.border = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'pattern':
      targetElement.style.background = `repeating-linear-gradient(45deg, ${style.primaryColor}, ${style.primaryColor} 10px, ${style.secondaryColor} 10px, ${style.secondaryColor} 20px)`;
      targetElement.style.border = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'arrow-left':
      targetElement.style.background = 'none';
      targetElement.style.border = 'none';
      targetElement.style.paddingLeft = '30px';
      targetElement.style.position = 'relative';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      // 使用伪元素添加箭头，不修改文字内容
      targetElement.style.setProperty('--arrow-left', 'true');
      targetElement.style.setProperty('--arrow-color', style.primaryColor);
      break;
      
    case 'arrow-right':
      targetElement.style.background = 'none';
      targetElement.style.border = 'none';
      targetElement.style.paddingRight = '30px';
      targetElement.style.position = 'relative';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      // 使用伪元素添加箭头，不修改文字内容
      targetElement.style.setProperty('--arrow-right', 'true');
      targetElement.style.setProperty('--arrow-color', style.primaryColor);
      break;
      
    case 'arrow-both':
      targetElement.style.background = 'none';
      targetElement.style.border = 'none';
      targetElement.style.paddingLeft = '30px';
      targetElement.style.paddingRight = '30px';
      targetElement.style.position = 'relative';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      // 使用伪元素添加箭头，不修改文字内容
      targetElement.style.setProperty('--arrow-both', 'true');
      targetElement.style.setProperty('--arrow-color', style.primaryColor);
      break;
      
    case 'underline-fancy':
      targetElement.style.background = 'none';
      targetElement.style.border = 'none';
      targetElement.style.position = 'relative';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      // 使用伪元素添加装饰线，不修改文字内容
      targetElement.style.setProperty('--underline-fancy', style.primaryColor);
      break;
      

    case 'border-dashed':
      targetElement.style.background = 'none';
      targetElement.style.border = `2px dashed ${style.primaryColor}`;
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
    case 'border-dotted':
      targetElement.style.background = 'none';
      targetElement.style.border = `2px dotted ${style.primaryColor}`;
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
      
      

      

      
    case 'custom':
      targetElement.style.background = style.primaryColor;
      targetElement.style.border = 'none';
      targetElement.style.textShadow = 'none';
      targetElement.style.boxShadow = 'none';
      break;
  }
  
  // ✨ 最终宽度保护：如果没有明确的宽度设置，确保元素保持原有尺寸
  if (!hasExplicitWidthSetting) {
    // 使用addTitleBarBackgroundEditor设置的原始宽度保护
    const savedOriginalWidth = targetElement.getAttribute('data-original-width');
    const currentMinWidth = targetElement.style.minWidth;
    
    if (savedOriginalWidth) {
      // 强制使用保存的原始宽度
      targetElement.style.minWidth = `${savedOriginalWidth}px`;
      targetElement.style.width = 'auto';
      targetElement.style.maxWidth = 'none';
      console.log('应用保存的原始宽度保护:', savedOriginalWidth + 'px');
    } else if (currentMinWidth && currentMinWidth !== 'auto') {
      console.log('保持现有的minWidth保护:', currentMinWidth);
    } else if (originalWidth > 0) {
      // 如果没有其他保护，设置一个基于当前宽度的保护
      targetElement.style.minWidth = `${originalWidth}px`;
      console.log('设置基于当前宽度的保护:', originalWidth + 'px');
    }
  }

}

// 重置标题栏样式
function resetTitleBarStyle() {
  const titleBarStyle = document.getElementById('titleBarStyle');
  const primaryColor = document.getElementById('primaryColor');
  const secondaryColor = document.getElementById('secondaryColor');
  const textColor = document.getElementById('textColor');
  const borderRadius = document.getElementById('borderRadius');
  const padding = document.getElementById('padding');
  const fontSize = document.getElementById('fontSize');
  
  // 重置为默认值
  titleBarStyle.value = 'default';
  primaryColor.value = '#4a8df8';
  secondaryColor.value = '#8cb6f8';
  textColor.value = '#000';
  borderRadius.value = 0;
  padding.value = 10;
  fontSize.value = 26;
  
  // 重置宽度设置
  const widthType = document.getElementById('widthType');
  const widthValue = document.getElementById('widthValue');
  if (widthType) widthType.value = 'auto';
  if (widthValue) widthValue.value = 300;
  
  // 实时更新预览和实际元素
  updateTitleBarStyle();
}

// 关闭标题栏内联编辑器
function closeTitleBarInlineEditor() {
  const editor = document.querySelector('.title-bar-inline-editor');
  if (editor) {
    editor.remove();
  }
}

  // 绑定标题栏内联编辑器事件
function bindTitleBarInlineEditorEvents(editorPanel, titleElement, section) {
  // 初始化预览
  updateTitleBarStyle();
  
  // 绑定关闭按钮事件
  const closeBtn = editorPanel.querySelector('.close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeTitleBarInlineEditor);
  }
  
  // 绑定所有控件的change事件
  const controls = editorPanel.querySelectorAll('select, input[type="range"], input[type="color"]');
  controls.forEach(control => {
    control.addEventListener('change', updateTitleBarStyle);
    control.addEventListener('input', updateTitleBarStyle); // 实时更新
  });
  
  // 绑定宽度值输入框的事件
  const widthValueInput = editorPanel.querySelector('#widthValue');
  if (widthValueInput) {
    widthValueInput.addEventListener('input', updateTitleBarStyle);
  }
  
  console.log('编辑样式事件绑定完成，控件数量:', controls.length);
}

// 更新集成的标题栏样式（普通区域）
function updateIntegratedTitleBarStyle(sectionId) {
  console.log('更新集成标题栏样式:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const styleType = document.getElementById(`titleBarStyle-${sectionId}`)?.value || 'default';
  const primaryColor = document.getElementById(`primaryColor-${sectionId}`)?.value || '#4a8df8';
  const secondaryColor = document.getElementById(`secondaryColor-${sectionId}`)?.value || '#8cb6f8';
  const textColor = document.getElementById(`textColor-${sectionId}`)?.value || '#000000';
  
  // 显示/隐藏次色输入框
  const secondaryColorInput = document.getElementById(`secondaryColor-${sectionId}`);
  if (secondaryColorInput) {
    const showSecondaryColor = ['gradient'].includes(styleType);
    secondaryColorInput.style.display = showSecondaryColor ? 'inline-block' : 'none';
  }
  
  // 保存样式到section
  section.titleBarStyle = {
    type: styleType,
    primaryColor: primaryColor,
    secondaryColor: secondaryColor,
    textColor: textColor,
    borderRadius: 0,
    padding: 10,
    fontSize: 26
  };
  
  // 应用样式到DOM
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElement = sectionElement.querySelector('.section-title-bar, .content-title');
    if (titleElement) {
      applyTitleBarStyleToDom(titleElement, section.titleBarStyle);
    }
  }
  
  console.log('集成标题栏样式已更新');
}

// 更新集成的hero标题栏样式
function updateIntegratedHeroTitleBarStyle(sectionId) {
  console.log('更新集成hero标题栏样式:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const styleType = document.getElementById(`heroTitleBarStyle-${sectionId}`)?.value || 'default';
  const primaryColor = document.getElementById(`heroPrimaryColor-${sectionId}`)?.value || '#4a8df8';
  const secondaryColor = document.getElementById(`heroSecondaryColor-${sectionId}`)?.value || '#8cb6f8';
  const textColor = document.getElementById(`heroTextColor-${sectionId}`)?.value || '#000000';
  
  // 显示/隐藏次色输入框
  const secondaryColorInput = document.getElementById(`heroSecondaryColor-${sectionId}`);
  if (secondaryColorInput) {
    const showSecondaryColor = ['gradient'].includes(styleType);
    secondaryColorInput.style.display = showSecondaryColor ? 'inline-block' : 'none';
  }
  
  // 保存样式到section
  section.titleBarStyle = {
    type: styleType,
    primaryColor: primaryColor,
    secondaryColor: secondaryColor,
    textColor: textColor,
    borderRadius: 0,
    padding: 10,
    fontSize: 26
  };
  
  // 应用样式到DOM
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElement = sectionElement.querySelector('.hero-title');
    if (titleElement) {
      applyTitleBarStyleToDom(titleElement, section.titleBarStyle);
    }
  }
  
  console.log('集成hero标题栏样式已更新');
}

// 应用标题栏样式到DOM元素
function applyTitleBarStyleToDom(titleElement, style) {
  if (!titleElement || !style) return;
  
  // 清除之前的样式
  titleElement.style.background = '';
  titleElement.style.border = '';
  titleElement.style.borderLeft = '';
  titleElement.style.borderBottom = '';
  titleElement.style.borderRadius = '';
  titleElement.style.boxShadow = '';
  titleElement.style.color = style.textColor || '#000000';
  
  // 根据样式类型应用不同的样式
  switch (style.type) {
      
    case 'gradient':
      titleElement.style.background = `linear-gradient(135deg, ${style.primaryColor}, ${style.secondaryColor})`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'border-left':
      titleElement.style.borderLeft = `4px solid ${style.primaryColor}`;
      titleElement.style.paddingLeft = `${(style.padding || 10) + 8}px`;
      break;
      
    case 'border-bottom':
      titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
      titleElement.style.paddingBottom = `${style.padding || 8}px`;
      break;
      
    case 'rounded':
      titleElement.style.background = style.primaryColor;
      titleElement.style.borderRadius = `${style.borderRadius || 8}px`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'shadow':
      titleElement.style.background = style.primaryColor;
      titleElement.style.boxShadow = `0 4px 8px rgba(0,0,0,0.2)`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    default:
      // 默认样式，不做特殊处理
      break;
  }
  
  // 应用字体大小
  if (style.fontSize) {
    titleElement.style.fontSize = `${style.fontSize}px`;
  }
}

// 更新集成的标题栏样式（普通区域）
function updateIntegratedTitleBarStyle(sectionId) {
  console.log('更新集成标题栏样式:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const styleType = document.getElementById(`titleBarStyle-${sectionId}`)?.value || 'default';
  const primaryColor = document.getElementById(`primaryColor-${sectionId}`)?.value || '#4a8df8';
  const secondaryColor = document.getElementById(`secondaryColor-${sectionId}`)?.value || '#8cb6f8';
  const textColor = document.getElementById(`textColor-${sectionId}`)?.value || '#000000';
  
  // 显示/隐藏次色输入框
  const secondaryColorInput = document.getElementById(`secondaryColor-${sectionId}`);
  if (secondaryColorInput) {
    const showSecondaryColor = ['gradient'].includes(styleType);
    secondaryColorInput.style.display = showSecondaryColor ? 'inline-block' : 'none';
  }
  
  // 保存样式到section
  section.titleBarStyle = {
    type: styleType,
    primaryColor: primaryColor,
    secondaryColor: secondaryColor,
    textColor: textColor,
    borderRadius: 0,
    padding: 10,
    fontSize: 26
  };
  
  // 应用样式到DOM
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElement = sectionElement.querySelector('.section-title-bar, .content-title');
    if (titleElement) {
      applyTitleBarStyleToDom(titleElement, section.titleBarStyle);
    }
  }
  
  console.log('集成标题栏样式已更新');
}

// 更新集成的hero标题栏样式
function updateIntegratedHeroTitleBarStyle(sectionId) {
  console.log('更新集成hero标题栏样式:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const styleType = document.getElementById(`heroTitleBarStyle-${sectionId}`)?.value || 'default';
  const primaryColor = document.getElementById(`heroPrimaryColor-${sectionId}`)?.value || '#4a8df8';
  const secondaryColor = document.getElementById(`heroSecondaryColor-${sectionId}`)?.value || '#8cb6f8';
  const textColor = document.getElementById(`heroTextColor-${sectionId}`)?.value || '#000000';
  
  // 显示/隐藏次色输入框
  const secondaryColorInput = document.getElementById(`heroSecondaryColor-${sectionId}`);
  if (secondaryColorInput) {
    const showSecondaryColor = ['gradient', 'pattern'].includes(styleType);
    secondaryColorInput.style.display = showSecondaryColor ? 'inline-block' : 'none';
  }
  
  // 保存样式到section
  section.titleBarStyle = {
    type: styleType,
    primaryColor: primaryColor,
    secondaryColor: secondaryColor,
    textColor: textColor,
    borderRadius: 0,
    padding: 10,
    fontSize: 26
  };
  
  // 应用样式到DOM
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElement = sectionElement.querySelector('.hero-title');
    if (titleElement) {
      applyTitleBarStyleToDom(titleElement, section.titleBarStyle);
    }
  }
  
  console.log('集成hero标题栏样式已更新');
}

// 应用标题栏样式到DOM元素
function applyTitleBarStyleToDom(titleElement, style) {
  if (!titleElement || !style) return;
  
  // 清除之前的样式
  titleElement.style.background = '';
  titleElement.style.border = '';
  titleElement.style.borderLeft = '';
  titleElement.style.borderBottom = '';
  titleElement.style.borderRadius = '';
  titleElement.style.boxShadow = '';
  titleElement.style.color = style.textColor || '#000000';
  
  // 清除CSS变量
  titleElement.style.removeProperty('--underline-fancy');
  
  // 根据样式类型应用不同的样式
  switch (style.type) {
      
    case 'gradient':
      titleElement.style.background = `linear-gradient(135deg, ${style.primaryColor}, ${style.secondaryColor})`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'border-left':
      titleElement.style.borderLeft = `4px solid ${style.primaryColor}`;
      titleElement.style.paddingLeft = `${(style.padding || 10) + 8}px`;
      break;
      
    case 'border-bottom':
      titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
      titleElement.style.paddingBottom = `${style.padding || 8}px`;
      break;
      
    case 'rounded':
      titleElement.style.background = style.primaryColor;
      titleElement.style.borderRadius = `${style.borderRadius || 8}px`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'shadow':
      titleElement.style.background = style.primaryColor;
      titleElement.style.boxShadow = `0 4px 8px rgba(0,0,0,0.2)`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'underline-fancy':
      titleElement.style.background = 'none';
      titleElement.style.border = 'none';
      titleElement.style.position = 'relative';
      titleElement.style.setProperty('--underline-fancy', style.primaryColor);
      break;
      
    case 'border-dashed':
      titleElement.style.background = 'none';
      titleElement.style.border = `2px dashed ${style.primaryColor}`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    case 'border-dotted':
      titleElement.style.background = 'none';
      titleElement.style.border = `2px dotted ${style.primaryColor}`;
      titleElement.style.padding = `${style.padding || 10}px`;
      break;
      
    default:
      // 默认样式，不做特殊处理
      break;
  }
  
  // 应用字体大小
  if (style.fontSize) {
    titleElement.style.fontSize = `${style.fontSize}px`;
  }
}

// 初始化工具栏中的样式控件值
function initializeToolbarStyleControls(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.titleBarStyle) return;
  
  const style = section.titleBarStyle;
  
  if (section.type === 'hero') {
    // Hero区域的控件
    const heroStyleSelect = document.getElementById(`heroTitleBarStyle-${sectionId}`);
    const heroPrimaryColor = document.getElementById(`heroPrimaryColor-${sectionId}`);
    const heroSecondaryColor = document.getElementById(`heroSecondaryColor-${sectionId}`);
    const heroTextColor = document.getElementById(`heroTextColor-${sectionId}`);
    
    if (heroStyleSelect) heroStyleSelect.value = style.type || 'default';
    if (heroPrimaryColor) heroPrimaryColor.value = style.primaryColor || '#4a8df8';
    if (heroSecondaryColor) {
      heroSecondaryColor.value = style.secondaryColor || '#8cb6f8';
      const showSecondaryColor = ['gradient', 'pattern'].includes(style.type);
      heroSecondaryColor.style.display = showSecondaryColor ? 'inline-block' : 'none';
    }
    if (heroTextColor) heroTextColor.value = style.textColor || '#000000';
  } else {
    // 普通区域的控件
    const styleSelect = document.getElementById(`titleBarStyle-${sectionId}`);
    const primaryColor = document.getElementById(`primaryColor-${sectionId}`);
    const secondaryColor = document.getElementById(`secondaryColor-${sectionId}`);
    const textColor = document.getElementById(`textColor-${sectionId}`);
    
    if (styleSelect) styleSelect.value = style.type || 'default';
    if (primaryColor) primaryColor.value = style.primaryColor || '#4a8df8';
    if (secondaryColor) {
      secondaryColor.value = style.secondaryColor || '#8cb6f8';
      const showSecondaryColor = ['gradient', 'pattern'].includes(style.type);
      secondaryColor.style.display = showSecondaryColor ? 'inline-block' : 'none';
    }
    if (textColor) textColor.value = style.textColor || '#000000';
  }
}

// 初始化工具栏中的样式控件值
function initializeToolbarStyleControls(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.titleBarStyle) return;
  
  const style = section.titleBarStyle;
  
  if (section.type === 'hero') {
    // Hero区域的控件
    const heroStyleSelect = document.getElementById(`heroTitleBarStyle-${sectionId}`);
    const heroPrimaryColor = document.getElementById(`heroPrimaryColor-${sectionId}`);
    const heroSecondaryColor = document.getElementById(`heroSecondaryColor-${sectionId}`);
    const heroTextColor = document.getElementById(`heroTextColor-${sectionId}`);
    
    if (heroStyleSelect) heroStyleSelect.value = style.type || 'default';
    if (heroPrimaryColor) heroPrimaryColor.value = style.primaryColor || '#4a8df8';
    if (heroSecondaryColor) {
      heroSecondaryColor.value = style.secondaryColor || '#8cb6f8';
      const showSecondaryColor = ['gradient', 'pattern'].includes(style.type);
      heroSecondaryColor.style.display = showSecondaryColor ? 'inline-block' : 'none';
    }
    if (heroTextColor) heroTextColor.value = style.textColor || '#000000';
  } else {
    // 普通区域的控件
    const styleSelect = document.getElementById(`titleBarStyle-${sectionId}`);
    const primaryColor = document.getElementById(`primaryColor-${sectionId}`);
    const secondaryColor = document.getElementById(`secondaryColor-${sectionId}`);
    const textColor = document.getElementById(`textColor-${sectionId}`);
    
    if (styleSelect) styleSelect.value = style.type || 'default';
    if (primaryColor) primaryColor.value = style.primaryColor || '#4a8df8';
    if (secondaryColor) {
      secondaryColor.value = style.secondaryColor || '#8cb6f8';
      const showSecondaryColor = ['gradient', 'pattern'].includes(style.type);
      secondaryColor.style.display = showSecondaryColor ? 'inline-block' : 'none';
    }
    if (textColor) textColor.value = style.textColor || '#000000';
  }
}

// 快速定位编辑器
function moveEditorToPosition(position) {
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  const canvas = document.getElementById('canvas');
  if (!editorPanel || !canvas) return;
  
  const canvasRect = canvas.getBoundingClientRect();
  const editorRect = editorPanel.getBoundingClientRect();
  const editorWidth = editorRect.width;
  const editorHeight = editorRect.height;
  
  let left, top;
  
  switch (position) {
    case 'top-right':
      left = canvasRect.width - editorWidth - 20;
      top = 20;
      break;
    case 'top-left':
      left = 20;
      top = 20;
      break;
    case 'bottom-right':
      left = canvasRect.width - editorWidth - 20;
      top = canvasRect.height - editorHeight - 20;
      break;
    case 'bottom-left':
      left = 20;
      top = canvasRect.height - editorHeight - 20;
      break;
    default:
      return;
  }
  
  // 添加动画效果
  editorPanel.style.transition = 'all 0.3s ease';
  editorPanel.style.left = left + 'px';
  editorPanel.style.top = top + 'px';
  
  // 移除动画
  setTimeout(() => {
    editorPanel.style.transition = '';
  }, 300);
}

// 使编辑器可拖拽
function makeEditorDraggable(editorPanel, canvas) {
  const header = editorPanel.querySelector('.inline-editor-header');
  if (!header) return;
  
  let isDragging = false;
  let startX, startY, startLeft, startTop;
  
  // 添加拖拽样式
  header.style.cursor = 'move';
  header.style.userSelect = 'none';
  
  // 鼠标按下事件
  header.addEventListener('mousedown', function(e) {
    if (e.target.classList.contains('close-btn')) return; // 不拖拽关闭按钮
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    
    const rect = editorPanel.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    startLeft = (rect.left - canvasRect.left) / __cz();
    startTop = (rect.top - canvasRect.top) / __cz();
    
    // 添加拖拽时的样式
    editorPanel.style.opacity = '0.8';
    editorPanel.style.transform = 'scale(1.02)';
    editorPanel.style.transition = 'none';
    
    e.preventDefault();
  });
  
  // 鼠标移动事件
  document.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    
    const deltaX = (e.clientX - startX) / __cz();
    const deltaY = (e.clientY - startY) / __cz();
    
    const newLeft = startLeft + deltaX;
    const newTop = startTop + deltaY;
    
    // 获取画布边界
    const canvasRect = canvas.getBoundingClientRect();
    const editorRect = editorPanel.getBoundingClientRect();
    
    // 限制在画布范围内
    const maxLeft = (canvasRect.width - editorRect.width) / __cz() - 20;
    const maxTop = (canvasRect.height - editorRect.height) / __cz() - 20;
    
    const clampedLeft = Math.max(20, Math.min(newLeft, maxLeft));
    const clampedTop = Math.max(20, Math.min(newTop, maxTop));
    
    editorPanel.style.left = clampedLeft + 'px';
    editorPanel.style.top = clampedTop + 'px';
  });
  
  // 鼠标释放事件
  document.addEventListener('mouseup', function() {
    if (isDragging) {
      isDragging = false;
      
      // 恢复样式
      editorPanel.style.opacity = '1';
      editorPanel.style.transform = 'scale(1)';
      editorPanel.style.transition = 'all 0.2s ease';
    }
  });
}

// 测试标题栏编辑功能
function testTitleBarEdit() {
  console.log('测试标题栏编辑功能...');
  
  // 查找所有标题栏
  const titleBars = document.querySelectorAll('.section-title-bar, .content-title');
  console.log('找到标题栏数量:', titleBars.length);
  
  titleBars.forEach((titleBar, index) => {
    console.log(`标题栏 ${index + 1}:`, titleBar.textContent, titleBar.className);
    
    // 标题栏已通过区域面板进行样式编辑，无需hover编辑按钮
    console.log(`标题栏 ${index + 1} 可通过区域面板进行样式编辑`);
    
    // 找到对应的section并设置宽度保护
    const sectionElement = titleBar.closest('[data-id]');
    if (sectionElement) {
      const sectionId = sectionElement.getAttribute('data-id');
      const section = contentSections.find(s => s.id === sectionId);
      if (section) {
        addTitleBarBackgroundEditor(titleBar, section);
        console.log(`标题栏 ${index + 1} 宽度保护已设置`);
      }
    }
  });
}

// 为合并区域中的所有文字元素添加可编辑功能
function makeMergedSectionTextEditable(sectionElement, section) {
  console.log('为合并区域添加文字编辑功能:', section.id);
  
  // 为所有文字元素添加编辑功能
  const titleElements = sectionElement.querySelectorAll('.hero-title, .section-title-bar, .content-title');
  const contentElements = sectionElement.querySelectorAll('.text, .hero-subtitle');
  
  // 为标题元素添加编辑功能
  titleElements.forEach((element, index) => {
    element.contentEditable = true;
    element.addEventListener('input', function() {
      // 找到对应的原始区域
      const sectionIndex = Math.floor(index / 2); // 每个区域通常有2个标题元素
      if (section.originalSections && section.originalSections[sectionIndex]) {
        section.originalSections[sectionIndex].title = this.innerHTML;
      }
    });
    element.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    element.setAttribute('data-placeholder', '点击编辑标题');
  });
  
  // 为内容元素添加编辑功能
  contentElements.forEach((element, index) => {
    element.contentEditable = true;
    element.addEventListener('input', function() {
      // 找到对应的原始区域
      if (section.originalSections && section.originalSections[index]) {
        if (element.classList.contains('hero-subtitle')) {
          section.originalSections[index].subtitle = this.innerHTML;
        } else {
          section.originalSections[index].content = this.innerHTML;
        }
      }
    });
    element.addEventListener('click', function(e) {
      e.stopPropagation();
      this.focus();
    });
    element.setAttribute('data-placeholder', '点击编辑内容');
  });
  
  // 为所有圆角矩形元素添加可编辑功能
  makeRoundedElementsEditable(sectionElement, section);
}

// 为所有圆角矩形元素添加可编辑功能
function makeRoundedElementsEditable(sectionElement, section) {
  console.log('开始为圆角元素添加可编辑功能:', section.id);
  
  // 查找所有具有圆角样式的元素
  const roundedElements = sectionElement.querySelectorAll('*');
  
  console.log('找到的圆角元素数量:', roundedElements.length);
  
  roundedElements.forEach(element => {
    // 检查元素是否已经有圆角样式
    const computedStyle = window.getComputedStyle(element);
    const borderRadius = computedStyle.borderRadius;
    
    console.log('检查元素:', element.tagName, element.className, 'borderRadius:', borderRadius);
    
    // 如果元素有圆角样式且不是输入控件，则添加可编辑功能
    if (borderRadius && borderRadius !== '0px' && 
        !element.tagName.match(/^(INPUT|SELECT|TEXTAREA|IMG|SVG|PATH|DIV)$/i) &&
        !element.classList.contains('toolbar-file') &&
        !element.classList.contains('toolbar-color') &&
        !element.classList.contains('toolbar-select') &&
        !element.classList.contains('toolbar-number') &&
        !element.classList.contains('integrated-toolbar') &&
        !element.classList.contains('toolbar-group') &&
        !element.classList.contains('toolbar-row') &&
        element.textContent.trim() &&
        element.offsetWidth > 0 &&
        element.offsetHeight > 0) {
      
        console.log('为元素添加可编辑功能:', element.tagName, element.className);
  
  // 添加可编辑功能
  element.contentEditable = true;
  element.setAttribute('data-editable', 'true');
  

      
      // 添加输入事件监听器
      element.addEventListener('input', function() {
        // 根据元素类型保存数据
        if (element.classList.contains('stat-value')) {
          section.statValue = this.innerHTML;
        } else if (element.classList.contains('stat-label')) {
          section.statLabel = this.innerHTML;
        } else {
          // 通用文本保存
          const elementId = element.id || element.className;
          if (!section.customTexts) {
            section.customTexts = {};
          }
          section.customTexts[elementId] = this.innerHTML;
        }
      });
      
      // 添加点击事件监听器
      element.addEventListener('click', function(e) {
        e.stopPropagation();
        this.focus();
      });
      
      // 添加编辑提示
      element.setAttribute('data-placeholder', '点击编辑文本');
      
      // 添加编辑样式
      element.classList.add('editable-element');
    }
  });
  
  // 为按钮文本添加特殊处理（处理没有onclick属性的按钮，但排除编辑样式按钮）
  const buttons = sectionElement.querySelectorAll('button:not([onclick])');
  buttons.forEach(button => {
    // 排除编辑样式按钮和其他功能按钮
    if (button.textContent.includes('编辑样式') || 
        button.textContent.includes('📝') ||
        button.textContent.includes('🎨') ||
        button.textContent.includes('🗑️') ||
        button.textContent.includes('📋') ||
        button.classList.contains('toolbar-btn') ||
        button.classList.contains('close-btn') ||
        button.classList.contains('reset-btn') ||
        button.classList.contains('done-btn')) {
      return; // 跳过这些按钮
    }
    
    if (button.textContent.trim() && !button.querySelector('img') && !button.contentEditable) {
      button.contentEditable = true;
      button.setAttribute('data-editable', 'true');
      
      button.addEventListener('input', function() {
        if (!section.buttonTexts) {
          section.buttonTexts = {};
        }
        section.buttonTexts[button.className] = this.innerHTML;
      });
      
      button.addEventListener('click', function(e) {
        e.stopPropagation();
        this.focus();
      });
      
      button.setAttribute('data-placeholder', '点击编辑按钮文本');
      button.classList.add('editable-element');
    }
  });
}



// 显示标题栏编辑器
function showTitleBarEditor(sectionId, titleBar) {
  console.log('显示标题栏编辑器:', sectionId);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.error('未找到section:', sectionId);
    return;
  }
  
  showTitleBarEditorInternal(sectionId, titleBar, section);
}

// 内部标题栏编辑器显示函数
function showTitleBarEditorInternal(sectionId, titleBar, targetSection) {
  
  // 创建编辑器HTML
  const editorId = `titleBarEditor_${sectionId}`;
  const editorHTML = `
    <div class="title-bar-editor" id="${editorId}">
      <div class="editor-header">
        <span class="editor-title">🎨 标题栏背景编辑</span>
        <button class="close-btn" onclick="hideTitleBarEditor('${sectionId}')">×</button>
      </div>
      <div class="editor-controls">
        <div class="control-row">
          <div class="control-item">
            <label>背景颜色</label>
            <input type="color" class="color-input" value="${targetSection.titleBarBgColor || '#4a8df8'}" onchange="updateTitleBarColor('${sectionId}', this.value)" title="背景颜色">
          </div>
          <div class="control-item">
            <label>渐变颜色</label>
            <input type="color" class="color-input" value="${targetSection.titleBarGradientColor || '#8cb6f8'}" onchange="updateTitleBarGradientColor('${sectionId}', this.value)" title="渐变颜色">
          </div>
        </div>
        <div class="control-row">
          <div class="control-item">
            <label>圆角大小</label>
            <input type="range" class="range-input" min="0" max="50" value="${targetSection.titleBarBorderRadius !== undefined ? targetSection.titleBarBorderRadius : 24}" onchange="updateTitleBarBorderRadius('${sectionId}', this.value)" title="圆角大小">
            <span class="range-value">${targetSection.titleBarBorderRadius !== undefined ? targetSection.titleBarBorderRadius : 24}px</span>
          </div>
          <div class="control-item">
            <label>内边距</label>
            <input type="range" class="range-input" min="5" max="30" value="${targetSection.titleBarPadding !== undefined ? targetSection.titleBarPadding : 10}" onchange="updateTitleBarPadding('${sectionId}', this.value)" title="内边距">
            <span class="range-value">${targetSection.titleBarPadding !== undefined ? targetSection.titleBarPadding : 10}px</span>
          </div>
        </div>
        <div class="control-row">
          <div class="control-item">
            <label>字体大小</label>
            <input type="range" class="range-input" min="16" max="40" value="${targetSection.titleBarFontSize !== undefined ? targetSection.titleBarFontSize : 26}" onchange="updateTitleBarFontSize('${sectionId}', this.value)" title="字体大小">
            <span class="range-value">${targetSection.titleBarFontSize !== undefined ? targetSection.titleBarFontSize : 26}px</span>
          </div>
          <div class="control-item">
            <label>文字颜色</label>
            <input type="color" class="color-input" value="${targetSection.titleBarTextColor || '#ffffff'}" onchange="updateTitleBarTextColor('${sectionId}', this.value)" title="文字颜色">
          </div>
        </div>
        <div class="control-actions">
          <button class="reset-btn" onclick="resetTitleBarStyles('${sectionId}')">重置</button>
          <button class="done-btn" onclick="hideTitleBarEditor('${sectionId}')">完成</button>
        </div>
      </div>
    </div>
  `;
  
  // 添加到页面
  document.body.insertAdjacentHTML('beforeend', editorHTML);
  
  // 定位编辑器
  const editor = document.getElementById(`titleBarEditor_${sectionId}`);
  const rect = titleBar.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // 计算最佳位置，避免超出视口
  let top = rect.bottom + 10;
  let left = rect.left;
  
  // 如果底部空间不够，显示在标题栏上方
  if (top + 300 > viewportHeight) {
    top = rect.top - 320;
  }
  
  // 如果右侧空间不够，调整左边距
  if (left + 450 > viewportWidth) {
    left = viewportWidth - 460;
  }
  
  // 确保不超出左边界
  if (left < 10) {
    left = 10;
  }
  
  editor.style.position = 'fixed';
  editor.style.top = Math.max(10, top) + 'px';
  editor.style.left = left + 'px';
  editor.style.zIndex = '99999';
  
  // 添加点击事件阻止冒泡
  editor.addEventListener('click', function(e) {
    e.stopPropagation();
  });
  
  // 添加背景点击关闭功能
  document.addEventListener('click', function closeEditor(e) {
    if (!editor.contains(e.target) && !titleBar.contains(e.target)) {
      hideTitleBarEditor(sectionId);
      document.removeEventListener('click', closeEditor);
    }
  });
}

// 隐藏标题栏编辑器
function hideTitleBarEditor(sectionId) {
  const editor = document.getElementById(`titleBarEditor_${sectionId}`);
  if (editor) {
    editor.remove();
  }
}

// 更新标题栏背景颜色
function updateTitleBarColor(sectionId, color) {
  console.log('更新标题栏背景颜色:', sectionId, color);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarBgColor = color;
  applyTitleBarStyles(sectionId);
}

// 更新标题栏渐变颜色
function updateTitleBarGradientColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarGradientColor = color;
  applyTitleBarStyles(sectionId);
}

// 更新标题栏圆角大小
function updateTitleBarBorderRadius(sectionId, radius) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarBorderRadius = parseInt(radius);
  applyTitleBarStyles(sectionId);
  
  // 更新显示的值
  const editor = document.getElementById(`titleBarEditor_${sectionId}`);
  if (editor) {
    const rangeValue = editor.querySelector('.range-input[onchange*="updateTitleBarBorderRadius"] + .range-value');
    if (rangeValue) {
      rangeValue.textContent = radius + 'px';
    }
  }
}

// 更新标题栏内边距
function updateTitleBarPadding(sectionId, padding) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarPadding = parseInt(padding);
  applyTitleBarStyles(sectionId);
  
  // 更新显示的值
  const editor = document.getElementById(`titleBarEditor_${sectionId}`);
  if (editor) {
    const rangeValue = editor.querySelector('.range-input[onchange*="updateTitleBarPadding"] + .range-value');
    if (rangeValue) {
      rangeValue.textContent = padding + 'px';
    }
  }
}

// 更新标题栏字体大小
function updateTitleBarFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarFontSize = parseInt(fontSize);
  applyTitleBarStyles(sectionId);
  
  // 更新显示的值
  const editor = document.getElementById(`titleBarEditor_${sectionId}`);
  if (editor) {
    const rangeValue = editor.querySelector('.range-input[onchange*="updateTitleBarFontSize"] + .range-value');
    if (rangeValue) {
      rangeValue.textContent = fontSize + 'px';
    }
  }
}

// 更新标题栏文字颜色
function updateTitleBarTextColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section.titleBarTextColor = color;
  applyTitleBarStyles(sectionId);
}

// 应用标题栏样式
function applyTitleBarStyles(sectionId) {
  console.log('应用标题栏样式:', sectionId);
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.error('未找到section:', sectionId);
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.error('未找到section元素:', sectionId);
    return;
  }
  
  const titleBar = sectionElement.querySelector('.section-title-bar');
  if (!titleBar) {
    console.error('未找到标题栏元素:', sectionId);
    return;
  }
  
  // 如果已经有新的标题栏样式设置，则不应用旧的样式
  if (section.titleBarStyle) {
    console.log('检测到新的标题栏样式，跳过旧样式应用');
    return;
  }
  
  // 应用背景颜色
  const bgColor = section.titleBarBgColor || '#4a8df8';
  const gradientColor = section.titleBarGradientColor || '#8cb6f8';
  titleBar.style.background = `linear-gradient(to right, ${bgColor}, ${gradientColor})`;
  
  // 应用圆角
  const borderRadius = section.titleBarBorderRadius !== undefined ? section.titleBarBorderRadius : 24;
  titleBar.style.borderRadius = borderRadius + 'px';
  
  // 应用内边距
  if (section.titleBarPadding !== undefined) {
    const padding = section.titleBarPadding;
    titleBar.style.padding = padding + 'px 24px';
  }
  // 如果没有设置自定义padding，不要覆盖CSS默认值
  
  // 应用字体大小
  const fontSize = section.titleBarFontSize !== undefined ? section.titleBarFontSize : 26;
  titleBar.style.fontSize = fontSize + 'px';
  
  // 应用文字颜色
  const textColor = section.titleBarTextColor || '#000000';
  titleBar.style.color = textColor;
}

// 应用合并区域样式
function applyMergedSectionStyles(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 应用合并区域的背景色（使用第一个区域的背景）
  if (section.backgroundColor) {
    sectionElement.style.background = section.backgroundColor;
  }
  
  // 应用合并区域的文字颜色（使用第一个区域的文字颜色）
  if (section.textColor) {
    sectionElement.style.color = section.textColor;
  }
  
  // 应用每个原始区域的对齐样式和Logo样式
  if (section.originalSections && section.originalSections.length > 0) {
    section.originalSections.forEach((originalSection, index) => {
      const titleElements = sectionElement.querySelectorAll('.hero-title, .section-title-bar, .content-title');
      const contentElements = sectionElement.querySelectorAll('.text, .hero-subtitle');
      
      // 应用标题对齐
      if (titleElements[index] && originalSection.titleAlign) {
        titleElements[index].style.textAlign = originalSection.titleAlign;
      }
      
      // 应用内容对齐
      if (contentElements[index] && originalSection.contentAlign) {
        contentElements[index].style.textAlign = originalSection.contentAlign;
      }
      
      // 应用Logo样式
      if (originalSection.type === 'hero') {
        applyMergedLogoStyles(sectionId, index);
      }
    });
  }
}

// 重置标题栏样式
function resetTitleBarStyles(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 重置所有标题栏样式
  delete section.titleBarBgColor;
  delete section.titleBarGradientColor;
  delete section.titleBarBorderRadius;
  delete section.titleBarPadding;
  delete section.titleBarFontSize;
  delete section.titleBarTextColor;
  
  // 重新应用样式
  applyTitleBarStyles(sectionId);
  
  // 重新创建编辑器以更新控件值
  hideTitleBarEditor(sectionId);
  const titleBar = document.querySelector(`[data-id="${sectionId}"] .section-title-bar`);
  if (titleBar) {
    showTitleBarEditor(sectionId, titleBar);
  }
}





// 显示合并提示
function showMergeHint() {
  const hint = document.createElement('div');
  hint.id = 'mergeHint';
  hint.className = 'merge-hint';
  hint.innerHTML = `
    <div class="hint-content">
      <div class="hint-header">
        <h3>🔗 区域合并模式</h3>
        <button class="hint-close-btn" onclick="cancelMerge()" title="关闭">×</button>
      </div>
      <p>点击选择要合并的区域，至少选择2个区域</p>
      <p>已选择: <span id="selectedCount">0</span> 个区域</p>
      <div class="hint-actions">
        <button onclick="executeMerge()" id="mergeBtn" disabled>执行合并</button>
        <button onclick="cancelMerge()">取消</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(hint);
  
  // 弹窗一直显示，不自动隐藏
}

// 处理合并模式下的区域点击
function handleMergeClick(sectionId) {
  if (!isMergeMode) return;
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 检查是否已经选择
  const isSelected = selectedSectionsForMerge.includes(sectionId);
  
  if (isSelected) {
    // 取消选择
    selectedSectionsForMerge = selectedSectionsForMerge.filter(id => id !== sectionId);
    sectionElement.classList.remove('selected-for-merge');
  } else {
    // 添加选择
    selectedSectionsForMerge.push(sectionId);
    sectionElement.classList.add('selected-for-merge');
  }
  
  // 更新UI
  updateMergeButton();
  updateMergeHint();
  
  console.log('合并选择更新:', selectedSectionsForMerge);
}

// 更新合并提示
function updateMergeHint() {
  const selectedCount = document.getElementById('selectedCount');
  const mergeBtn = document.getElementById('mergeBtn');
  
  if (selectedCount) {
    selectedCount.textContent = selectedSectionsForMerge.length;
  }
  
  if (mergeBtn) {
    mergeBtn.disabled = selectedSectionsForMerge.length < 2;
    mergeBtn.textContent = selectedSectionsForMerge.length < 2 ? 
      '执行合并' : `执行合并 (${selectedSectionsForMerge.length}个区域)`;
  }
}

// 执行合并
function executeMerge() {
  if (selectedSectionsForMerge.length < 2) {
    alert('请至少选择2个区域进行合并');
    return;
  }
  
  console.log('开始执行合并:', selectedSectionsForMerge);
  
  // 获取要合并的区域
  const sectionsToMerge = selectedSectionsForMerge.map(id => 
    contentSections.find(s => s.id === id)
  ).filter(Boolean);
  
  if (sectionsToMerge.length < 2) {
    alert('选择的区域无效');
    return;
  }
  
  // 创建合并后的区域
  const mergedSection = createMergedSection(sectionsToMerge);
  
  // 记录要删除的区域在原数组中的位置
  const positionsToRemove = selectedSectionsForMerge.map(id => {
    const index = contentSections.findIndex(s => s.id === id);
    return { id, index };
  }).filter(item => item.index !== -1);
  
  // 找到第一个被选中区域的位置（用于插入合并后的区域）
  const firstPosition = Math.min(...positionsToRemove.map(item => item.index));
  
  // 按索引倒序删除，避免索引变化问题
  positionsToRemove.sort((a, b) => b.index - a.index);
  positionsToRemove.forEach(item => {
    contentSections.splice(item.index, 1);
  });
  
  // 在第一个被选中区域的位置插入合并后的区域
  contentSections.splice(firstPosition, 0, mergedSection);
  
  // 重新渲染内容
  renderContent();
  
  // 移除合并提示
  const mergeHint = document.getElementById('mergeHint');
  if (mergeHint) {
    mergeHint.remove();
  }
  

  
  console.log('合并完成:', mergedSection);
}

// 创建合并后的区域
function createMergedSection(sections) {
  const mergedSection = {
    id: 'merged_' + Date.now(),
    type: 'merged',
    backgroundColor: 'transparent',
    textColor: '#333333',
    mergedFrom: sections.map(s => s.id),
    mergedAt: new Date().toISOString(),
    originalSections: sections.map(s => ({
      id: s.id,
      title: s.title,
      content: s.content,
      type: s.type,
      backgroundColor: s.backgroundColor,
      textColor: s.textColor,
      backgroundImage: s.backgroundImage,
      backgroundSettings: s.backgroundSettings,
      titleBarBgColor: s.titleBarBgColor,
      titleBarGradientColor: s.titleBarGradientColor,
      titleBarBorderRadius: s.titleBarBorderRadius,
      titleBarPadding: s.titleBarPadding,
      titleBarFontSize: s.titleBarFontSize,
      titleBarTextColor: s.titleBarTextColor,
      logo: s.logo,
      logoSize: s.logoSize,
      subtitle: s.subtitle,
      table: s.table,
      statValue: s.statValue,
      statLabel: s.statLabel,
      buttonTexts: s.buttonTexts,
      customTexts: s.customTexts
    }))
  };
  
  // 使用第一个区域的背景色和背景图片作为合并区域的背景
  if (sections.length > 0) {
    const baseSection = sections[0];
    mergedSection.backgroundColor = baseSection.backgroundColor || 'transparent';
    mergedSection.textColor = baseSection.textColor || '#333333';
    mergedSection.backgroundImage = baseSection.backgroundImage;
    mergedSection.backgroundSettings = baseSection.backgroundSettings;
    
    console.log('合并区域创建，继承背景图片:', baseSection.backgroundImage ? '有' : '无');
  }
  
  return mergedSection;
}

// 取消合并
function cancelMerge() {
  selectedSectionsForMerge = [];
  clearAllSelections();
  
  // 移除合并提示
  const mergeHint = document.getElementById('mergeHint');
  if (mergeHint) {
    mergeHint.remove();
  }
  

}

// 完成编辑
function finishEdit(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 移除所有可编辑状态，但保留复制内容框的编辑功能
  const editableElements = sectionElement.querySelectorAll('[contenteditable="true"]');
  editableElements.forEach(element => {
    // 检查是否是复制的内容框，如果是则不禁用编辑功能
    if (element.hasAttribute('data-copied-text')) {
      // 保留复制内容框的编辑功能，只移除编辑提示
      element.removeAttribute('data-placeholder');
      element.removeAttribute('data-editable');
      element.classList.remove('editable-element');
    } else {
      // 对于原始元素，完全禁用编辑功能
    element.contentEditable = false;
    element.removeAttribute('data-placeholder');
    element.removeAttribute('data-editable');
    element.classList.remove('editable-element');
    }
  });
  
  // 移除表格控制面板
  const tableControls = sectionElement.querySelector('.table-controls');
  if (tableControls) {
    tableControls.remove();
  }
  
  // 隐藏功能面板
  hideSectionToolbar(sectionId);
  
  // 恢复编辑控件
  const editControls = sectionElement.querySelector('.edit-controls');
  if (editControls) {
    editControls.innerHTML = `
      <button class="edit-btn" onclick="editSection('${sectionId}')">编辑</button>
      <button class="delete-btn" onclick="deleteSection('${sectionId}')">删除</button>
    `;
  }
  
  console.log('编辑已完成:', sectionId);
}

// 显示区域功能面板
function showSectionToolbar(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 移除其他区域的功能面板
  hideAllSectionToolbars();
  
  // 创建功能面板
  const toolbar = document.createElement('div');
  toolbar.className = 'integrated-toolbar';
  toolbar.setAttribute('data-section-id', sectionId);
  
  // 添加标题栏和关闭按钮
  const toolbarHTML = `
    <div class="toolbar-header">
      <h3 class="toolbar-title">${section.title || section.type} 设置</h3>
      <button class="toolbar-close" onclick="hideSectionToolbar('${sectionId}')" title="关闭面板">×</button>
    </div>
    ${createToolbarHTML(section)}
  `;
  
  toolbar.innerHTML = toolbarHTML;
  
  // 将功能面板添加到body
  document.body.appendChild(toolbar);
  
  // 绑定功能面板的事件
  bindToolbarEvents(sectionId);
  
  // 初始化样式控件的值
  setTimeout(() => {
    initializeToolbarStyleControls(sectionId);
  }, 100);
  
  // 防止面板内的点击事件导致面板消失
  toolbar.addEventListener('click', function(e) {
    e.stopPropagation();
  });
  
  // 防止面板内的拖拽事件导致面板消失
  toolbar.addEventListener('mousedown', function(e) {
    e.stopPropagation();
  });
  
  toolbar.addEventListener('mousemove', function(e) {
    e.stopPropagation();
  });
  
  toolbar.addEventListener('mouseup', function(e) {
    e.stopPropagation();
  });
}

// 隐藏区域功能面板
function hideSectionToolbar(sectionId) {
  const toolbar = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"]`);
  if (toolbar) {
    toolbar.remove();
  }
}

// 隐藏所有区域功能面板
function hideAllSectionToolbars() {
  const toolbars = document.querySelectorAll('.integrated-toolbar');
  toolbars.forEach(toolbar => {
    toolbar.remove();
  });
}

// 创建功能面板HTML
function createToolbarHTML(section) {
  // 根据区域类型创建不同的功能面板
  if (section.type === 'hero') {
    return createHeroToolbarHTML(section);
  } else {
    return createSectionToolbarHTML(section);
  }
}

// 创建Hero区域的功能面板
function createHeroToolbarHTML(section) {
  return `
    <div class="toolbar-row">
        <div class="toolbar-group">
          <span class="toolbar-label">Logo</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadLogoImage('${section.id}', this)" title="上传Logo图片">
          <button class="toolbar-btn" onclick="removeLogo('${section.id}')" title="移除Logo">🗑️</button>
          <select class="toolbar-select" onchange="changeLogoSize('${section.id}', this.value)" title="Logo尺寸">
            <option value="small">小 (30px)</option>
            <option value="medium" selected>中 (50px)</option>
            <option value="large">大 (80px)</option>
            <option value="xlarge">超大 (120px)</option>
            <option value="custom">自定义</option>
          </select>
          <input type="number" class="toolbar-number" placeholder="自定义高度" min="10" max="300" onchange="changeLogoCustomSize('${section.id}', this.value)" title="自定义Logo高度" style="display: none;">
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">Logo位置</span>
          <input type="range" class="toolbar-range" min="0" max="100" value="${section.logoVerticalPosition || 9}" onchange="changeLogoVerticalPosition('${section.id}', this.value)" title="Logo垂直位置">
          <span class="toolbar-value" id="logoVerticalValue-${section.id}">${section.logoVerticalPosition || 9}%</span>
          <input type="range" class="toolbar-range" min="20" max="200" value="${section.logoScale || 90}" onchange="changeLogoScale('${section.id}', this.value)" title="Logo缩放">
          <span class="toolbar-value" id="logoScaleValue-${section.id}">${section.logoScale || 90}%</span>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">背景</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadBackgroundImage('${section.id}', this)" title="上传背景图片">
          <input type="color" class="toolbar-color" value="#ffffff" onchange="changeBackgroundColor('${section.id}', this.value)" title="背景颜色">
          <button class="toolbar-btn" onclick="showGradientEditor('${section.id}')" title="编辑渐变背景">🎨</button>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">操作</span>
          <button class="toolbar-btn" onclick="duplicateSection('${section.id}')" title="复制区域">📋</button>
          <button class="toolbar-btn" onclick="deleteSection('${section.id}')" title="删除区域">🗑️</button>
          <button class="toolbar-btn" onclick="duplicateContentBox('${section.id}')" title="复制内容框">📝</button>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">主标题</span>
          <select class="toolbar-select" onchange="changeTitleFontFamily('${section.id}', this.value)" title="主标题字体">
            <option value="inherit">默认</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="'Times New Roman', serif">Times</option>
            <option value="'Microsoft YaHei', sans-serif">雅黑</option>
            <option value="'SimSun', serif">宋体</option>
          </select>
          <select class="toolbar-select" onchange="changeTitleFontSize('${section.id}', this.value)" title="主标题字号">
            <option value="inherit">默认</option>
            <option value="24px">24</option>
            <option value="28px">28</option>
            <option value="32px">32</option>
            <option value="36px">36</option>
            <option value="40px">40</option>
            <option value="44px">44</option>
            <option value="48px">48</option>
            <option value="52px">52</option>
            <option value="54px">54</option>
            <option value="56px">56</option>
            <option value="60px">60</option>
            <option value="64px">64</option>
            <option value="72px">72</option>
            <option value="80px">80</option>
            <option value="96px">96</option>
            <option value="105px" ${section.titleFontSize === '105px' || (!section.titleFontSize && section.type === 'hero') ? 'selected' : ''}>105</option>
            <option value="120px">120</option>
            <option value="custom">自定义</option>
          </select>
          <input type="number" class="toolbar-number" placeholder="自定义字号" min="12" max="200" onchange="changeTitleFontSize('${section.id}', this.value + 'px')" title="自定义主标题字号" style="display: none; width: 80px;">
          <input type="color" class="toolbar-color" value="#333333" onchange="changeTitleColor('${section.id}', this.value)" title="主标题颜色">
          <div class="align-controls">
            <button class="toolbar-btn align-btn" data-align="left" onclick="changeTitleAlign('${section.id}', 'left')" title="主标题左对齐">⫷</button>
            <button class="toolbar-btn align-btn" data-align="center" onclick="changeTitleAlign('${section.id}', 'center')" title="主标题居中">⫸⫷</button>
            <button class="toolbar-btn align-btn" data-align="right" onclick="changeTitleAlign('${section.id}', 'right')" title="主标题右对齐">⫸</button>
          </div>
        </div>
        

        
        <div class="toolbar-group">
          <span class="toolbar-label">副标题</span>
          <select class="toolbar-select" onchange="changeSubtitleFontFamily('${section.id}', this.value)" title="副标题字体">
            <option value="inherit">默认</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="'Times New Roman', serif">Times</option>
            <option value="'Microsoft YaHei', sans-serif">雅黑</option>
            <option value="'SimSun', serif">宋体</option>
          </select>
          <select class="toolbar-select" onchange="changeSubtitleFontSize('${section.id}', this.value)" title="副标题字号">
            <option value="inherit">默认</option>
            <option value="14px">14</option>
            <option value="16px">16</option>
            <option value="18px">18</option>
            <option value="20px">20</option>
            <option value="22px">22</option>
            <option value="24px">24</option>
            <option value="26px">26</option>
            <option value="28px">28</option>
            <option value="30px">30</option>
            <option value="32px">32</option>
            <option value="36px">36</option>
            <option value="40px">40</option>
            <option value="44px">44</option>
            <option value="48px" ${section.subtitleFontSize === '48px' || (!section.subtitleFontSize && section.type === 'hero') ? 'selected' : ''}>48</option>
            <option value="custom">自定义</option>
          </select>
          <input type="number" class="toolbar-number" placeholder="自定义字号" min="12" max="150" onchange="changeSubtitleFontSize('${section.id}', this.value + 'px')" title="自定义副标题字号" style="display: none; width: 80px;">
          <input type="color" class="toolbar-color" value="#666666" onchange="changeSubtitleColor('${section.id}', this.value)" title="副标题颜色">
          <div class="align-controls">
            <button class="toolbar-btn align-btn" data-align="left" onclick="changeSubtitleAlign('${section.id}', 'left')" title="副标题左对齐">⫷</button>
            <button class="toolbar-btn align-btn" data-align="center" onclick="changeSubtitleAlign('${section.id}', 'center')" title="副标题居中">⫸⫷</button>
            <button class="toolbar-btn align-btn" data-align="right" onclick="changeSubtitleAlign('${section.id}', 'right')" title="副标题右对齐">⫸</button>
          </div>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">主标题段落样式</span>
          <div class="paragraph-style-controls">
            <label>行间距:</label>
            <input type="range" class="toolbar-range" min="1" max="3" step="0.1" value="${section.titleLineHeight || '1.1'}" oninput="updateHeroTitleStyleRealTime('${section.id}', 'lineHeight', this.value)" onchange="updateHeroTitleStyle('${section.id}', 'lineHeight', this.value)" title="主标题行间距">
            <input type="number" class="toolbar-number" min="1" max="3" step="0.1" value="${section.titleLineHeight || '1.1'}" onchange="updateHeroTitleStyleRealTime('${section.id}', 'lineHeight', this.value); updateHeroTitleStyle('${section.id}', 'lineHeight', this.value)" title="主标题行间距数值">
            <span class="toolbar-value" id="heroTitleLineHeightValue-${section.id}">${section.titleLineHeight || '1.1'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>字间距:</label>
            <input type="range" class="toolbar-range" min="-2" max="10" step="0.1" value="${parseFloat(section.titleLetterSpacing) || 0}" oninput="updateHeroTitleStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px')" onchange="updateHeroTitleStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="主标题字间距">
            <input type="number" class="toolbar-number" min="-2" max="10" step="0.1" value="${parseFloat(section.titleLetterSpacing) || 0}" onchange="updateHeroTitleStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px'); updateHeroTitleStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="主标题字间距数值">
            <span class="toolbar-value" id="heroTitleLetterSpacingValue-${section.id}">${section.titleLetterSpacing || '0px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>词间距:</label>
            <input type="range" class="toolbar-range" min="-5" max="20" step="0.1" value="${parseFloat(section.titleWordSpacing) || 0}" oninput="updateHeroTitleStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px')" onchange="updateHeroTitleStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="主标题词间距">
            <input type="number" class="toolbar-number" min="-5" max="20" step="0.1" value="${parseFloat(section.titleWordSpacing) || 0}" onchange="updateHeroTitleStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px'); updateHeroTitleStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="主标题词间距数值">
            <span class="toolbar-value" id="heroTitleWordSpacingValue-${section.id}">${section.titleWordSpacing || '0px'}</span>
          </div>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">副标题段落样式</span>
          <div class="paragraph-style-controls">
            <label>行间距:</label>
            <input type="range" class="toolbar-range" min="1" max="3" step="0.1" value="${section.subtitleLineHeight || '1.2'}" oninput="updateHeroSubtitleStyleRealTime('${section.id}', 'lineHeight', this.value)" onchange="updateHeroSubtitleStyle('${section.id}', 'lineHeight', this.value)" title="副标题行间距">
            <input type="number" class="toolbar-number" min="1" max="3" step="0.1" value="${section.subtitleLineHeight || '1.2'}" onchange="updateHeroSubtitleStyleRealTime('${section.id}', 'lineHeight', this.value); updateHeroSubtitleStyle('${section.id}', 'lineHeight', this.value)" title="副标题行间距数值">
            <span class="toolbar-value" id="heroSubtitleLineHeightValue-${section.id}">${section.subtitleLineHeight || '1.2'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>字间距:</label>
            <input type="range" class="toolbar-range" min="-2" max="10" step="0.1" value="${parseFloat(section.subtitleLetterSpacing) || 0}" oninput="updateHeroSubtitleStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px')" onchange="updateHeroSubtitleStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="副标题字间距">
            <input type="number" class="toolbar-number" min="-2" max="10" step="0.1" value="${parseFloat(section.subtitleLetterSpacing) || 0}" onchange="updateHeroSubtitleStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px'); updateHeroSubtitleStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="副标题字间距数值">
            <span class="toolbar-value" id="heroSubtitleLetterSpacingValue-${section.id}">${section.subtitleLetterSpacing || '0px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>词间距:</label>
            <input type="range" class="toolbar-range" min="-5" max="20" step="0.1" value="${parseFloat(section.subtitleWordSpacing) || 0}" oninput="updateHeroSubtitleStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px')" onchange="updateHeroSubtitleStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="副标题词间距">
            <input type="number" class="toolbar-number" min="-5" max="20" step="0.1" value="${parseFloat(section.subtitleWordSpacing) || 0}" onchange="updateHeroSubtitleStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px'); updateHeroSubtitleStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="副标题词间距数值">
            <span class="toolbar-value" id="heroSubtitleWordSpacingValue-${section.id}">${section.subtitleWordSpacing || '0px'}</span>
          </div>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">文字位置</span>
          <div class="position-controls">
            <label>主标题位置:</label>
            <input type="range" class="position-slider" min="-500" max="500" value="${section.titleTopOffset || 176}" oninput="updateTitlePositionRealTime('${section.id}', this.value)" onchange="changeTitlePosition('${section.id}', this.value)" title="主标题上下位置">
            <span class="position-value">${section.titleTopOffset || 176}px</span>
          </div>
          <div class="position-controls">
            <label>副标题位置:</label>
            <input type="range" class="position-slider" min="-500" max="500" value="${section.subtitleTopOffset || 156}" oninput="updateSubtitlePositionRealTime('${section.id}', this.value)" onchange="changeSubtitlePosition('${section.id}', this.value)" title="副标题上下位置">
            <span class="position-value">${section.subtitleTopOffset || 156}px</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

// 创建普通区域的功能面板
function createSectionToolbarHTML(section) {
  // 如果是合并区域，创建特殊的工具栏
  if (section.type === 'merged') {
    return createMergedSectionToolbarHTML(section);
  }
  
  return `
    <div class="toolbar-row">
      <div class="toolbar-row">
        <div class="toolbar-group">
          <span class="toolbar-label">背景</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadBackgroundImage('${section.id}', this)" title="上传背景图片">
          <input type="color" class="toolbar-color" value="#ffffff" onchange="changeBackgroundColor('${section.id}', this.value)" title="背景颜色">
          <button class="toolbar-btn" onclick="showGradientEditor('${section.id}')" title="编辑渐变背景">🎨</button>
        </div>
        
        ${section.id === 'qr-section' ? `
        <div class="toolbar-group">
          <span class="toolbar-label">QR Code</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadQRCodeFromPanel('${section.id}', this)" title="上传QR Code">
          <button class="toolbar-btn" onclick="removeQRCode('${section.id}')" title="移除QR Code">🗑️</button>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">QR Code位置</span>
          <input type="range" class="toolbar-range" min="0" max="100" value="${section.qrVerticalPosition || 50}" onchange="changeQRVerticalPosition('${section.id}', this.value)" title="QR Code垂直位置">
          <span class="toolbar-value" id="qrVerticalValue-${section.id}">${section.qrVerticalPosition || 50}%</span>
          <input type="range" class="toolbar-range" min="20" max="200" value="${section.qrScale || 100}" onchange="changeQRScale('${section.id}', this.value)" title="QR Code缩放">
          <span class="toolbar-value" id="qrScaleValue-${section.id}">${section.qrScale || 100}%</span>
        </div>
        ` : ''}
        
        <div class="toolbar-group">
          <span class="toolbar-label">操作</span>
          <button class="toolbar-btn" onclick="duplicateSection('${section.id}')" title="复制区域">📋</button>
          <button class="toolbar-btn" onclick="deleteSection('${section.id}')" title="删除区域">🗑️</button>
          <button class="toolbar-btn" onclick="duplicateContentBox('${section.id}')" title="复制内容框">📝</button>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">标题</span>
          <select class="toolbar-select" onchange="changeSectionTitleFontFamily('${section.id}', this.value)" title="标题字体">
            <option value="inherit">默认</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="'Times New Roman', serif">Times</option>
            <option value="'Microsoft YaHei', sans-serif">雅黑</option>
            <option value="'SimSun', serif">宋体</option>
          </select>
          <select class="toolbar-select" onchange="changeSectionTitleFontSize('${section.id}', this.value)" title="标题字号">
            <option value="inherit">默认</option>
            <option value="16px">16</option>
            <option value="18px">18</option>
            <option value="20px">20</option>
            <option value="22px">22</option>
            <option value="24px">24</option>
            <option value="26px">26</option>
            <option value="28px">28</option>
            <option value="30px">30</option>
            <option value="32px">32</option>
            <option value="36px">36</option>
            <option value="40px">40</option>
            <option value="44px">44</option>
            <option value="48px">48</option>
            <option value="52px">52</option>
            <option value="54px">54</option>
            <option value="56px">56</option>
            <option value="custom">自定义</option>
          </select>
          <input type="number" class="toolbar-number" placeholder="自定义字号" min="12" max="150" onchange="changeSectionTitleFontSize('${section.id}', this.value + 'px')" title="自定义标题字号" style="display: none; width: 80px;">
          <input type="color" class="toolbar-color" value="#333333" onchange="changeSectionTitleColor('${section.id}', this.value)" title="标题颜色">
          <div class="align-controls">
            <button class="toolbar-btn align-btn" data-align="left" onclick="changeSectionTitleAlign('${section.id}', 'left')" title="标题左对齐">⫷</button>
            <button class="toolbar-btn align-btn" data-align="center" onclick="changeSectionTitleAlign('${section.id}', 'center')" title="标题居中">⫸⫷</button>
            <button class="toolbar-btn align-btn" data-align="right" onclick="changeSectionTitleAlign('${section.id}', 'right')" title="标题右对齐">⫸</button>
          </div>
        </div>
        

        
        <div class="toolbar-group">
          <span class="toolbar-label">标题框宽度</span>
          <div class="width-controls">
            <input type="range" class="toolbar-range" min="100" max="800" value="${section.titleBarWidth || 400}" oninput="updateTitleBarWidthRealTime('${section.id}', this.value)" onchange="updateTitleBarWidth('${section.id}', this.value)" title="标题框宽度">
            <span class="toolbar-value" id="titleBarWidthValue-${section.id}">${section.titleBarWidth || 400}px</span>
          </div>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">内容</span>
          <select class="toolbar-select" onchange="changeSectionContentFontFamily('${section.id}', this.value)" title="内容字体">
            <option value="inherit">默认</option>
            <option value="Arial, sans-serif">Arial</option>
            <option value="'Times New Roman', serif">Times</option>
            <option value="'Microsoft YaHei', sans-serif">雅黑</option>
            <option value="'SimSun', serif">宋体</option>
          </select>
          <select class="toolbar-select" onchange="changeSectionContentFontSize('${section.id}', this.value)" title="内容字号">
            <option value="inherit" ${!section.contentFontSize || section.contentFontSize === 'inherit' ? 'selected' : ''}>默认</option>
            <option value="12px" ${section.contentFontSize === '12px' ? 'selected' : ''}>12</option>
            <option value="14px" ${section.contentFontSize === '14px' ? 'selected' : ''}>14</option>
            <option value="16px" ${section.contentFontSize === '16px' ? 'selected' : ''}>16</option>
            <option value="18px" ${section.contentFontSize === '18px' ? 'selected' : ''}>18</option>
            <option value="20px" ${section.contentFontSize === '20px' ? 'selected' : ''}>20</option>
            <option value="22px" ${section.contentFontSize === '22px' ? 'selected' : ''}>22</option>
            <option value="24px" ${section.contentFontSize === '24px' ? 'selected' : ''}>24</option>
            <option value="26px" ${section.contentFontSize === '26px' ? 'selected' : ''}>26</option>
            <option value="28px" ${section.contentFontSize === '28px' ? 'selected' : ''}>28</option>
            <option value="30px" ${section.contentFontSize === '30px' ? 'selected' : ''}>30</option>
            <option value="32px" ${section.contentFontSize === '32px' ? 'selected' : ''}>32</option>
            <option value="36px" ${section.contentFontSize === '36px' ? 'selected' : ''}>36</option>
            <option value="40px" ${section.contentFontSize === '40px' ? 'selected' : ''}>40</option>
            <option value="44px" ${section.contentFontSize === '44px' ? 'selected' : ''}>44</option>
            <option value="48px" ${section.contentFontSize === '48px' ? 'selected' : ''}>48</option>
            <option value="custom" ${section.contentFontSize && !['inherit', '12px', '14px', '16px', '18px', '20px', '22px', '24px', '26px', '28px', '30px', '32px', '36px', '40px', '44px', '48px'].includes(section.contentFontSize) ? 'selected' : ''}>自定义</option>
          </select>
          <input type="number" class="toolbar-number" placeholder="自定义字号" min="12" max="120" onchange="changeSectionContentFontSize('${section.id}', this.value + 'px')" title="自定义内容字号" style="display: none; width: 80px;">
          <input type="color" class="toolbar-color" value="#333333" onchange="changeSectionContentColor('${section.id}', this.value)" title="内容颜色">
          <div class="align-controls">
            <button class="toolbar-btn align-btn" data-align="left" onclick="changeSectionContentAlign('${section.id}', 'left')" title="内容左对齐">⫷</button>
            <button class="toolbar-btn align-btn" data-align="center" onclick="changeSectionContentAlign('${section.id}', 'center')" title="内容居中">⫸⫷</button>
            <button class="toolbar-btn align-btn" data-align="right" onclick="changeSectionContentAlign('${section.id}', 'right')" title="内容右对齐">⫸</button>
          </div>
          <button class="toolbar-btn" onclick="addContentImage('${section.id}')" title="添加内容图片">🖼️</button>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">段落样式</span>
          <div class="paragraph-style-controls">
            <label>行间距:</label>
            <input type="range" class="toolbar-range" min="1" max="3" step="0.1" value="${section.contentLineHeight || '1.5'}" oninput="updateParagraphStyleRealTime('${section.id}', 'lineHeight', this.value)" onchange="updateParagraphStyle('${section.id}', 'lineHeight', this.value)" title="行间距">
            <input type="number" class="toolbar-number" min="1" max="3" step="0.1" value="${section.contentLineHeight || '1.5'}" onchange="updateParagraphStyleRealTime('${section.id}', 'lineHeight', this.value); updateParagraphStyle('${section.id}', 'lineHeight', this.value)" title="行间距数值">
            <input type="number" class="toolbar-number" min="1" max="3" step="0.1" value="${section.contentLineHeight || '1.5'}" onchange="updateParagraphStyleRealTime('${section.id}', 'lineHeight', this.value); updateParagraphStyle('${section.id}', 'lineHeight', this.value)" title="行间距数值">
            <span class="toolbar-value" id="lineHeightValue-${section.id}">${section.contentLineHeight || '1.5'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>字间距:</label>
            <input type="range" class="toolbar-range" min="-2" max="10" step="0.1" value="${parseFloat(section.contentLetterSpacing) || 0.7}" oninput="updateParagraphStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px')" onchange="updateParagraphStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="字间距">
            <input type="number" class="toolbar-number" min="-2" max="10" step="0.1" value="${parseFloat(section.contentLetterSpacing) || 0.7}" onchange="updateParagraphStyleRealTime('${section.id}', 'letterSpacing', this.value + 'px'); updateParagraphStyle('${section.id}', 'letterSpacing', this.value + 'px')" title="字间距数值">
            <span class="toolbar-value" id="letterSpacingValue-${section.id}">${section.contentLetterSpacing || '0.7px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>词间距:</label>
            <input type="range" class="toolbar-range" min="-5" max="20" step="0.1" value="${parseFloat(section.contentWordSpacing) || 0}" oninput="updateParagraphStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px')" onchange="updateParagraphStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="词间距">
            <input type="number" class="toolbar-number" min="-5" max="20" step="0.1" value="${parseFloat(section.contentWordSpacing) || 0}" onchange="updateParagraphStyleRealTime('${section.id}', 'wordSpacing', this.value + 'px'); updateParagraphStyle('${section.id}', 'wordSpacing', this.value + 'px')" title="词间距数值">
            <span class="toolbar-value" id="wordSpacingValue-${section.id}">${section.contentWordSpacing || '0px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>首行缩进:</label>
            <input type="range" class="toolbar-range" min="0" max="50" step="0.1" value="${parseFloat(section.contentTextIndent) || 0}" oninput="updateParagraphStyleRealTime('${section.id}', 'textIndent', this.value + 'px')" onchange="updateParagraphStyle('${section.id}', 'textIndent', this.value + 'px')" title="首行缩进">
            <input type="number" class="toolbar-number" min="0" max="50" step="0.1" value="${parseFloat(section.contentTextIndent) || 0}" onchange="updateParagraphStyleRealTime('${section.id}', 'textIndent', this.value + 'px'); updateParagraphStyle('${section.id}', 'textIndent', this.value + 'px')" title="首行缩进数值">
            <span class="toolbar-value" id="textIndentValue-${section.id}">${section.contentTextIndent || '0px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>段落上边距:</label>
            <input type="range" class="toolbar-range" min="0" max="30" step="0.1" value="${parseFloat(section.contentMarginTop) || 0}" oninput="updateParagraphStyleRealTime('${section.id}', 'marginTop', this.value + 'px')" onchange="updateParagraphStyle('${section.id}', 'marginTop', this.value + 'px')" title="段落上边距">
            <input type="number" class="toolbar-number" min="0" max="30" step="0.1" value="${parseFloat(section.contentMarginTop) || 0}" onchange="updateParagraphStyleRealTime('${section.id}', 'marginTop', this.value + 'px'); updateParagraphStyle('${section.id}', 'marginTop', this.value + 'px')" title="段落上边距数值">
            <span class="toolbar-value" id="marginTopValue-${section.id}">${section.contentMarginTop || '0px'}</span>
          </div>
          <div class="paragraph-style-controls">
            <label>段落下边距:</label>
            <input type="range" class="toolbar-range" min="0" max="30" step="0.1" value="${parseFloat(section.contentMarginBottom) || 0}" oninput="updateParagraphStyleRealTime('${section.id}', 'marginBottom', this.value + 'px')" onchange="updateParagraphStyle('${section.id}', 'marginBottom', this.value + 'px')" title="段落下边距">
            <input type="number" class="toolbar-number" min="0" max="30" step="0.1" value="${parseFloat(section.contentMarginBottom) || 0}" onchange="updateParagraphStyleRealTime('${section.id}', 'marginBottom', this.value + 'px'); updateParagraphStyle('${section.id}', 'marginBottom', this.value + 'px')" title="段落下边距数值">
            <span class="toolbar-value" id="marginBottomValue-${section.id}">${section.contentMarginBottom || '0px'}</span>
          </div>

        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">文字位置</span>
          <div class="position-controls">
            <label>标题位置:</label>
            <input type="range" class="position-slider" min="-500" max="500" value="${section.sectionTitleTopOffset || 0}" oninput="updateSectionTitlePositionRealTime('${section.id}', this.value)" onchange="changeSectionTitlePosition('${section.id}', this.value)" title="标题上下位置">
            <span class="position-value">${section.sectionTitleTopOffset || 0}px</span>
          </div>
          <div class="position-controls">
            <label>内容位置:</label>
            <input type="range" class="position-slider" min="-500" max="500" value="${section.sectionContentTopOffset || 0}" oninput="updateSectionContentPositionRealTime('${section.id}', this.value)" onchange="changeSectionContentPosition('${section.id}', this.value)" title="内容上下位置">
            <span class="position-value">${section.sectionContentTopOffset || 0}px</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

// 创建合并区域的功能面板
function createMergedSectionToolbarHTML(section) {
  // 确保使用最新的section数据
  const currentSection = contentSections.find(s => s.id === section.id);
  if (currentSection) {
    section = currentSection;
  }
  
  if (!section.originalSections || section.originalSections.length === 0) {
    return createSectionToolbarHTML(section);
  }
  
  // 为每个原始区域创建功能控制
  const sectionControls = section.originalSections.map((originalSection, index) => {
    let controls = `
      <div class="toolbar-group">
        <span class="toolbar-label">第${index + 1}个区域</span>
    `;
    
    // 如果是Hero区域，添加Logo控制
    if (originalSection.type === 'hero') {
      controls += `
        <div class="toolbar-group">
          <span class="toolbar-label">Logo</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadMergedLogoImage('${section.id}', ${index}, this)" title="上传Logo图片">
          <button class="toolbar-btn" onclick="removeMergedLogo('${section.id}', ${index})" title="移除Logo">🗑️</button>
          <select class="toolbar-select" onchange="changeMergedLogoSize('${section.id}', ${index}, this.value)" title="Logo尺寸">
            <option value="small">小 (30px)</option>
            <option value="medium" selected>中 (50px)</option>
            <option value="large">大 (80px)</option>
            <option value="xlarge">超大 (120px)</option>
            <option value="custom">自定义</option>
          </select>
        </div>
      `;
    }
    

    
    // 添加对齐控制
    controls += `
        <div class="align-controls">
          <button class="toolbar-btn align-btn" data-align="left" onclick="changeMergedSectionTitleAlign('${section.id}', ${index}, 'left')" title="标题左对齐">⫷</button>
          <button class="toolbar-btn align-btn" data-align="center" onclick="changeMergedSectionTitleAlign('${section.id}', ${index}, 'center')" title="标题居中">⫸⫷</button>
          <button class="toolbar-btn align-btn" data-align="right" onclick="changeMergedSectionTitleAlign('${section.id}', ${index}, 'right')" title="标题右对齐">⫸</button>
        </div>
        <div class="align-controls">
          <button class="toolbar-btn align-btn" data-align="left" onclick="changeMergedSectionContentAlign('${section.id}', ${index}, 'left')" title="内容左对齐">⫷</button>
          <button class="toolbar-btn align-btn" data-align="center" onclick="changeMergedSectionContentAlign('${section.id}', ${index}, 'center')" title="内容居中">⫸⫷</button>
          <button class="toolbar-btn align-btn" data-align="right" onclick="changeMergedSectionContentAlign('${section.id}', ${index}, 'right')" title="内容右对齐">⫸</button>
        </div>
      </div>
    `;
    
    return controls;
  }).join('');
  
  return `
    <div class="toolbar-row">
      <div class="toolbar-row">
        <div class="toolbar-group">
          <span class="toolbar-label">背景</span>
          <input type="file" class="toolbar-file" accept="image/*" onchange="uploadBackgroundImage('${section.id}', this)" title="上传背景图片">
          <input type="color" class="toolbar-color" value="#ffffff" onchange="changeBackgroundColor('${section.id}', this.value)" title="背景颜色">
          <button class="toolbar-btn" onclick="showGradientEditor('${section.id}')" title="编辑渐变背景">🎨</button>
          <span class="toolbar-label">${section.backgroundImage ? '有背景图片' : '无背景图片'}</span>
        </div>
        
        <div class="toolbar-group">
          <span class="toolbar-label">操作</span>
          <button class="toolbar-btn" onclick="duplicateSection('${section.id}')" title="复制区域">📋</button>
          <button class="toolbar-btn" onclick="deleteSection('${section.id}')" title="删除区域">🗑️</button>
          <button class="toolbar-btn" onclick="duplicateContentBox('${section.id}')" title="复制内容框">📝</button>
        </div>
        
        ${sectionControls}
      </div>
    </div>
  `;
}

// 绑定功能面板事件
function bindToolbarEvents(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 设置主标题对齐按钮状态
  const titleAlignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeTitleAlign"]`);
  titleAlignmentButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-align') === (section.titleAlign || 'center')) {
      btn.classList.add('active');
    }
  });
  
  // 设置副标题对齐按钮状态
  const subtitleAlignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSubtitleAlign"]`);
  subtitleAlignmentButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-align') === (section.subtitleAlign || 'center')) {
      btn.classList.add('active');
    }
  });
  
  // 设置区域标题对齐按钮状态
  const sectionTitleAlignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSectionTitleAlign"]`);
  sectionTitleAlignmentButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-align') === (section.sectionTitleAlign || 'left')) {
      btn.classList.add('active');
    }
  });
  
  // 设置区域内容对齐按钮状态
  const sectionContentAlignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSectionContentAlign"]`);
  sectionContentAlignmentButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-align') === (section.sectionContentAlign || 'left')) {
      btn.classList.add('active');
    }
  });
  
  // 设置主标题的当前值
  const titleFontSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeTitleFontFamily"]`);
  if (titleFontSelect && section.titleFontFamily) {
    titleFontSelect.value = section.titleFontFamily;
  }
  
  const titleSizeSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeTitleFontSize"]`);
  if (titleSizeSelect && section.titleFontSize) {
    titleSizeSelect.value = section.titleFontSize;
  }
  
  const titleColorInput = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-color[onchange*="changeTitleColor"]`);
  if (titleColorInput && section.titleColor) {
    titleColorInput.value = section.titleColor;
  }
  
  // 设置副标题的当前值
  const subtitleFontSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSubtitleFontFamily"]`);
  if (subtitleFontSelect && section.subtitleFontFamily) {
    subtitleFontSelect.value = section.subtitleFontFamily;
  }
  
  const subtitleSizeSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSubtitleFontSize"]`);
  if (subtitleSizeSelect && section.subtitleFontSize) {
    subtitleSizeSelect.value = section.subtitleFontSize;
  }
  
  const subtitleColorInput = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-color[onchange*="changeSubtitleColor"]`);
  if (subtitleColorInput && section.subtitleColor) {
    subtitleColorInput.value = section.subtitleColor;
  }
  
  // 设置普通区域标题的当前值
  const sectionTitleFontSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSectionTitleFontFamily"]`);
  if (sectionTitleFontSelect && section.sectionTitleFontFamily) {
    sectionTitleFontSelect.value = section.sectionTitleFontFamily;
  }
  
  const sectionTitleSizeSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSectionTitleFontSize"]`);
  if (sectionTitleSizeSelect && section.sectionTitleFontSize) {
    sectionTitleSizeSelect.value = section.sectionTitleFontSize;
  }
  
  const sectionTitleColorInput = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-color[onchange*="changeSectionTitleColor"]`);
  if (sectionTitleColorInput && section.sectionTitleColor) {
    sectionTitleColorInput.value = section.sectionTitleColor;
  }
  
  // 设置普通区域内容的当前值
  const sectionContentFontSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSectionContentFontFamily"]`);
  if (sectionContentFontSelect && section.sectionContentFontFamily) {
    sectionContentFontSelect.value = section.sectionContentFontFamily;
  }
  
  const sectionContentSizeSelect = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-select[onchange*="changeSectionContentFontSize"]`);
  if (sectionContentSizeSelect && section.sectionContentFontSize) {
    sectionContentSizeSelect.value = section.sectionContentFontSize;
  }
  
  const sectionContentColorInput = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-color[onchange*="changeSectionContentColor"]`);
  if (sectionContentColorInput && section.sectionContentColor) {
    sectionContentColorInput.value = section.sectionContentColor;
  }
  

  
  // 设置背景颜色值
  const bgColorInput = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .toolbar-color[onchange*="changeBackgroundColor"]`);
  if (bgColorInput && section.backgroundColor) {
    bgColorInput.value = section.backgroundColor;
  }
}

// 清除所有内联编辑
function clearInlineEdit() {
  // 移除所有可编辑状态（包括合并区域中的元素）
  const editableElements = document.querySelectorAll('[contenteditable="true"]');
  editableElements.forEach(element => {
    element.contentEditable = false;
    // 移除编辑提示属性
    element.removeAttribute('data-placeholder');
    // 移除可编辑标记
    element.removeAttribute('data-editable');
    // 移除可编辑样式类
    element.classList.remove('editable-element');
  });
  
  // 移除所有标题栏编辑状态
  const titleBars = document.querySelectorAll('[data-editable-title-bar="true"]');
  titleBars.forEach(titleBar => {
    titleBar.removeAttribute('data-editable-title-bar');
    titleBar.classList.remove('editable-title-bar');
    titleBar.removeAttribute('title');
  });
  
  // 移除所有表格控制面板
  const tableControls = document.querySelectorAll('.table-controls');
  tableControls.forEach(control => {
    control.remove();
  });
  
  // 移除所有标题栏编辑器
  const titleBarEditors = document.querySelectorAll('.title-bar-editor');
  titleBarEditors.forEach(editor => {
    editor.remove();
  });
  
  // 恢复所有编辑控件
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    const sectionId = section.getAttribute('data-id');
    const editControls = section.querySelector('.edit-controls');
    if (editControls) {
      editControls.innerHTML = `
        <button class="edit-btn" onclick="editSection('${sectionId}')">编辑</button>
        <button class="delete-btn" onclick="deleteSection('${sectionId}')">删除</button>
      `;
    }
  });
  
  // 隐藏所有功能面板
  hideAllSectionToolbars();
}

// 上传Logo图片 - 作为前景元素
function uploadLogoImage(sectionId, input) {
  const file = input.files[0];
  if (!file) return;
  
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    return;
  }
  
  // 验证文件大小（限制为5MB）
  if (file.size > 5 * 1024 * 1024) {
    alert('图片文件大小不能超过5MB');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = function(e) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      // 直接更新section中的logo数据
      section.logo = e.target.result;
      
      // 更新DOM中的logo图片
      updateLogoInDOM(sectionId, e.target.result);
      
      // 立即移除logo阴影和边框效果
      removeLogoEffects(sectionId);
      
      // 确保logo立即显示
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      if (sectionElement) {
        const logoElement = sectionElement.querySelector('.logo');
        const logoImg = sectionElement.querySelector('.logo img');
        if (logoElement && logoImg) {
          // 确保logo容器可见
          logoElement.style.display = 'inline-block';
          logoElement.style.visibility = 'visible';
          logoElement.style.opacity = '1';
          
          // 确保logo图片可见
          logoImg.style.display = 'inline-block';
          logoImg.style.visibility = 'visible';
          logoImg.style.opacity = '1';
          
          // 设置默认尺寸（如果还没有设置）
          if (!section.logoSize) {
            section.logoSize = 90;
            logoImg.style.height = '90px';
          } else {
            logoImg.style.height = section.logoSize + 'px';
          }
          
          // 设置默认位置和缩放（如果还没有设置）
          if (section.logoVerticalPosition === undefined) {
            section.logoVerticalPosition = 9;
            logoElement.style.setProperty('--logo-vertical-position', '9%');
          }
          if (section.logoScale === undefined) {
            section.logoScale = 90;
            logoElement.style.setProperty('--logo-scale', '0.9');
          }
          
          console.log('Logo已上传并立即显示');
        }
      }
    }
  };
  
  reader.onerror = function() {
    alert('图片读取失败，请重试');
  };
  
  reader.readAsDataURL(file);
  input.value = ''; // 清空input
}

// 上传合并区域Logo图片
function uploadMergedLogoImage(sectionId, sectionIndex, input) {
  const file = input.files[0];
  if (!file) return;
  
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    return;
  }
  
  // 验证文件大小（限制为5MB）
  if (file.size > 5 * 1024 * 1024) {
    alert('图片文件大小不能超过5MB');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = function(e) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section && section.originalSections && section.originalSections[sectionIndex]) {
      // 更新原始区域中的logo数据
      section.originalSections[sectionIndex].logo = e.target.result;
      
      // 更新DOM中的logo图片
      updateMergedLogoInDOM(sectionId, sectionIndex, e.target.result);
      
      // 移除logo阴影和边框效果
      setTimeout(() => {
        removeLogoEffects(sectionId);
      }, 100);
    }
  };
  
  reader.onerror = function() {
    alert('图片读取失败，请重试');
  };
  
  reader.readAsDataURL(file);
  input.value = ''; // 清空input
}





// 更新DOM中的Logo图片
function updateLogoInDOM(sectionId, imageData) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const logoElement = sectionElement.querySelector('.logo img');
    if (logoElement) {
      logoElement.src = imageData;
      console.log('Logo图片已更新');
      
      // 确保logo立即显示
      logoElement.style.display = 'inline-block';
      logoElement.style.visibility = 'visible';
      logoElement.style.opacity = '1';
      
      // 移除logo阴影和边框效果
      if (imageData.includes('data:image/jpeg') || 
          imageData.includes('data:image/png') || 
          imageData.includes('data:image/gif') || 
          imageData.includes('data:image/webp') || 
          imageData.includes('data:image/bmp') || 
          imageData.includes('data:image/tiff')) {
        logoElement.style.setProperty('box-shadow', 'none', 'important');
        logoElement.style.setProperty('border', 'none', 'important');
        logoElement.style.setProperty('border-radius', '0', 'important');
        logoElement.style.setProperty('outline', 'none', 'important');
      }
      
      // 确保logo容器也可见
      const logoContainer = sectionElement.querySelector('.logo');
      if (logoContainer) {
        logoContainer.style.display = 'inline-block';
        logoContainer.style.visibility = 'visible';
        logoContainer.style.opacity = '1';
      }
    }
  }
}

// 更新合并区域DOM中的Logo图片
function updateMergedLogoInDOM(sectionId, sectionIndex, imageData) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const logoElements = sectionElement.querySelectorAll('.logo img');
    if (logoElements[sectionIndex]) {
      logoElements[sectionIndex].src = imageData;
      console.log('合并区域Logo图片已更新:', sectionIndex);
      
      // 移除logo阴影和边框效果
      if (imageData.includes('data:image/jpeg') || 
          imageData.includes('data:image/png') || 
          imageData.includes('data:image/gif') || 
          imageData.includes('data:image/webp') || 
          imageData.includes('data:image/bmp') || 
          imageData.includes('data:image/tiff')) {
        logoElements[sectionIndex].style.setProperty('box-shadow', 'none', 'important');
        logoElements[sectionIndex].style.setProperty('border', 'none', 'important');
        logoElements[sectionIndex].style.setProperty('border-radius', '0', 'important');
        logoElements[sectionIndex].style.setProperty('outline', 'none', 'important');
      }
    }
  }
}

// 将Logo转换为浮动图片
function convertLogoToFloatingImage(sectionId, imageData) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 获取原Logo占位符的位置
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  let logoX = 50, logoY = 50, logoWidth = 200, logoHeight = 100;
  
  if (sectionElement) {
    const logoElement = sectionElement.querySelector('.logo');
    if (logoElement) {
      // 获取Logo的样式信息
      const logoStyle = window.getComputedStyle(logoElement);
      const logoImg = logoElement.querySelector('img');
      
      if (logoImg) {
        // 使用Logo图片的实际尺寸
        logoWidth = logoImg.offsetWidth || 200;
        logoHeight = logoImg.offsetHeight || 100;
      }
      
      // 计算Logo在section中的相对位置
      const sectionRect = sectionElement.getBoundingClientRect();
      const logoRect = logoElement.getBoundingClientRect();
      
      // 计算相对于section的位置
      logoX = logoRect.left - sectionRect.left;
      logoY = logoRect.top - sectionRect.top;
      
      // 确保位置在合理范围内
      logoX = Math.max(0, logoX);
      logoY = Math.max(0, logoY);
      
      // 调整Logo位置，让它显示在section的顶部中央
      const sectionWidth = sectionRect.width;
      logoX = (sectionWidth - logoWidth) / 2; // 水平居中
      logoY = 10; // 距离顶部10px，更紧凑
    }
  }
  
  // 存储Logo间距设置到section中
  if (!section.logoSpacing) {
    section.logoSpacing = 20; // 默认间距20px
  }
  
  // 创建浮动图片数据
  const floatingImageData = {
    id: `logo_${sectionId}_${Date.now()}`,
    src: imageData,
    x: logoX,
    y: logoY,
    width: logoWidth,
    height: logoHeight,
    rotation: 0,
    opacity: 1,
    scale: 1,
    zIndex: 10, // Logo层级在文字下方
    type: 'logo', // 标记为Logo类型
    name: 'Logo',
    visible: true,
    locked: false,
    objectFit: 'contain', // Logo使用contain保持比例
    borderRadius: 0, // Logo通常不需要圆角
    blendMode: 'normal',
    shadow: {
      enabled: false,
      x: 0,
      y: 0,
      blur: 0,
      color: '#000000',
      opacity: 0.3
    }
  };
  
  // 添加到浮动图片数组
  if (!window.floatingImages) {
    window.floatingImages = [];
  }
  window.floatingImages.push(floatingImageData);
  
  // 更新图层面板
  updateIntegratedLayerList();
  
  // 隐藏原来的Logo占位符并调整文字位置
  if (sectionElement) {
    const logoElement = sectionElement.querySelector('.logo');
    if (logoElement) {
      logoElement.style.display = 'none';
      
      // 获取Logo的高度，用于调整文字位置
      const logoHeight = logoElement.offsetHeight || 100;
      const logoMarginBottom = parseInt(window.getComputedStyle(logoElement).marginBottom) || 30;
      const logoSpacing = section.logoSpacing || 20; // 使用可配置的间距
      const totalLogoSpace = logoHeight + logoMarginBottom + logoSpacing;
      
      // 调整标题和副标题的位置
      if (titleElement) {
        titleElement.style.marginTop = totalLogoSpace + 'px';
        titleElement.style.transition = 'margin-top 0.3s ease';
      }
      
      if (subtitleElement) {
        subtitleElement.style.transition = 'margin-top 0.3s ease';
      }
    }
  }
  
  // 创建浮动图片元素
  const floatingImageElement = createFloatingImageElement(floatingImageData);
  
  // 添加到画布
  const canvas = document.getElementById('canvas');
  if (canvas) {
    canvas.appendChild(floatingImageElement);
    
    // 使图片可拖拽和调整大小
    makeImageDraggable(floatingImageElement, floatingImageData);
    makeImageResizable(floatingImageElement, floatingImageData);
    
    // 自动选中新创建的Logo
    selectFloatingImage(floatingImageData.id);
    
    // 自动显示Logo属性面板
    showInlineImageProperties(floatingImageData.id);
    
    console.log('Logo已转换为浮动图片:', floatingImageData.id);
  }
}

// 改变Logo垂直位置
function changeLogoVerticalPosition(sectionId, position) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const logoElement = sectionElement.querySelector('.logo');
  if (!logoElement) return;
  
  // 更新CSS变量
  logoElement.style.setProperty('--logo-vertical-position', position + '%');
  
  // 更新显示值
  const valueElement = document.getElementById(`logoVerticalValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = position + '%';
  }
  
  console.log('Logo垂直位置已更新:', position + '%');
}

// 改变Logo缩放
function changeLogoScale(sectionId, scale) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const logoElement = sectionElement.querySelector('.logo');
  if (!logoElement) return;
  
  // 更新CSS变量
  const scaleValue = scale / 100;
  logoElement.style.setProperty('--logo-scale', scaleValue);
  
  // 更新显示值
  const valueElement = document.getElementById(`logoScaleValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = scale + '%';
  }
  
  console.log('Logo缩放已更新:', scale + '%');
}

// 移除Logo
function removeLogo(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    // 恢复默认的Logo占位符
    section.logo = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlZWVlZWUiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+TG9nbzwvdGV4dD48L3N2Zz4=';
    
    // 显示原来的Logo占位符并恢复文字位置
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    if (sectionElement) {
      const logoElement = sectionElement.querySelector('.logo');
      if (logoElement) {
        logoElement.style.display = 'block';
        
        // 恢复标题和副标题的原始位置
        const titleElement = sectionElement.querySelector('.hero-title');
        const subtitleElement = sectionElement.querySelector('.hero-subtitle');
        
        if (titleElement) {
          titleElement.style.marginTop = '';
          titleElement.style.transition = 'margin-top 0.3s ease';
        }
        
        if (subtitleElement) {
          subtitleElement.style.transition = 'margin-top 0.3s ease';
        }
      }
    }
    
    // 移除相关的浮动Logo图层
    if (window.floatingImages) {
      const logoImages = window.floatingImages.filter(img => img.id.startsWith(`logo_${sectionId}_`));
      logoImages.forEach(img => {
        const imgElement = document.getElementById(img.id);
        if (imgElement) {
          imgElement.remove();
        }
      });
      window.floatingImages = window.floatingImages.filter(img => !img.id.startsWith(`logo_${sectionId}_`));
      updateIntegratedLayerList();
    }
    
    renderContent();
    console.log('Logo已移除:', sectionId);
  }
}

// 处理Logo点击事件
function handleLogoClick(sectionId) {
  // 创建隐藏的文件输入框
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  fileInput.multiple = false; // 只允许选择单个文件
  
  fileInput.onchange = function() {
    if (this.files && this.files[0]) {
      uploadLogoImage(sectionId, this);
    }
    // 移除临时创建的元素
    if (document.body.contains(fileInput)) {
      document.body.removeChild(fileInput);
    }
  };
  
  // 处理取消选择的情况
  fileInput.oncancel = function() {
    if (document.body.contains(fileInput)) {
      document.body.removeChild(fileInput);
    }
  };
  
  // 添加到页面并立即触发点击
  document.body.appendChild(fileInput);
  fileInput.click();
}

// 改变Logo垂直位置
function changeLogoVerticalPosition(sectionId, position) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const logoElement = sectionElement.querySelector('.logo');
  if (!logoElement) return;
  
  // 更新CSS变量
  logoElement.style.setProperty('--logo-vertical-position', position + '%');
  
  // 更新显示值
  const valueElement = document.getElementById(`logoVerticalValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = position + '%';
  }
  
  console.log('Logo垂直位置已更新:', position + '%');
}

// 改变Logo缩放
function changeLogoScale(sectionId, scale) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const logoElement = sectionElement.querySelector('.logo');
  if (!logoElement) return;
  
  // 更新CSS变量
  const scaleValue = scale / 100;
  logoElement.style.setProperty('--logo-scale', scaleValue);
  
  // 更新显示值
  const valueElement = document.getElementById(`logoScaleValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = scale + '%';
  }
  
  console.log('Logo缩放已更新:', scale + '%');
}

// 处理合并区域Logo点击事件
function handleMergedLogoClick(sectionId, sectionIndex) {
  // 创建隐藏的文件输入框
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  fileInput.multiple = false; // 只允许选择单个文件
  
  fileInput.onchange = function() {
    if (this.files && this.files[0]) {
      uploadMergedLogoImage(sectionId, sectionIndex, this);
    }
    // 移除临时创建的元素
    if (document.body.contains(fileInput)) {
      document.body.removeChild(fileInput);
    }
  };
  
  // 处理取消选择的情况
  fileInput.oncancel = function() {
    if (document.body.contains(fileInput)) {
      document.body.removeChild(fileInput);
    }
  };
  
  // 添加到页面并立即触发点击
  document.body.appendChild(fileInput);
  fileInput.click();
}

// 改变Logo尺寸
function changeLogoSize(sectionId, size) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 定义尺寸映射
  const sizeMap = {
    'small': 30,
    'medium': 50,
    'large': 80,
    'xlarge': 120
  };
  
  if (size === 'custom') {
    // 显示自定义尺寸输入框
    const customInput = document.querySelector(`[data-id="${sectionId}"] .toolbar-number`);
    if (customInput) {
      customInput.style.display = 'inline-block';
      customInput.focus();
    }
    return;
  }
  
  // 隐藏自定义尺寸输入框
  const customInput = document.querySelector(`[data-id="${sectionId}"] .toolbar-number`);
  if (customInput) {
    customInput.style.display = 'none';
  }
  
  // 设置Logo尺寸
  section.logoSize = sizeMap[size] || 50;
  applyLogoStyles(sectionId);
  
  console.log('Logo尺寸已更改:', size, section.logoSize + 'px');
}

// 改变Logo自定义尺寸
function changeLogoCustomSize(sectionId, height) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const heightValue = parseInt(height);
  if (heightValue >= 10 && heightValue <= 300) {
    section.logoSize = heightValue;
    applyLogoStyles(sectionId);
    console.log('Logo自定义尺寸已更改:', heightValue + 'px');
  }
}

// 应用Logo样式
function applyLogoStyles(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const logoImg = document.querySelector(`[data-id="${sectionId}"] .logo img`);
  if (logoImg) {
    logoImg.style.height = (section.logoSize || 50) + 'px';
    logoImg.style.width = 'auto';
  }
}

// 调整Logo和文字之间的间距
function adjustLogoTextSpacing(sectionId, spacing) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 更新间距设置
  section.logoSpacing = spacing;
  
  // 查找相关的Logo浮动图层
  if (window.floatingImages) {
    const logoImages = window.floatingImages.filter(img => img.id.startsWith(`logo_${sectionId}_`));
    if (logoImages.length > 0) {
      // 重新计算文字位置
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      if (sectionElement) {
        const titleElement = sectionElement.querySelector('.hero-title');
        if (titleElement) {
          const logoHeight = 100; // 默认Logo高度
          const logoMarginBottom = 30; // 默认底部间距
          const totalLogoSpace = logoHeight + logoMarginBottom + spacing;
          
          titleElement.style.marginTop = totalLogoSpace + 'px';
          titleElement.style.transition = 'margin-top 0.3s ease';
        }
      }
    }
  }
  
  console.log('Logo文字间距已调整:', spacing + 'px');
}

// 控制所有区域Logo和文字间距的函数
function controlHeroLogoSpacing(spacing) {
  // 只查找右侧H5内容区域内的区域，不包括左侧操作栏
  const canvas = document.getElementById('canvas');
  if (!canvas) {
    console.error('找不到canvas元素');
    return;
  }
  
  const allSections = canvas.querySelectorAll('.section');
  
  console.log('找到H5内容区域数量:', allSections.length);
  
  allSections.forEach(section => {
    // 直接设置CSS变量
    section.style.setProperty('--logo-text-spacing', spacing + 'px');
    
    // 添加过渡动画效果
    section.style.transition = 'all 0.3s ease';
    
    console.log('已设置H5区域间距为:', spacing + 'px');
  });
  
  // 同时直接设置logo元素的margin-bottom作为备用方案
  const logoElements = canvas.querySelectorAll('.logo');
  console.log('找到H5区域logo元素数量:', logoElements.length);
  
  logoElements.forEach(logo => {
    logo.style.marginBottom = spacing + 'px';
    console.log('已设置H5区域logo元素margin-bottom为:', spacing + 'px');
  });
  
  // 强制重新计算样式
  if (logoElements.length > 0) {
    logoElements[0].offsetHeight; // 触发重排
  }
  
  // 如果找不到logo元素，尝试通过区域内的logo来设置
  if (logoElements.length === 0) {
    allSections.forEach(section => {
      const logoInSection = section.querySelector('.logo');
      if (logoInSection) {
        logoInSection.style.marginBottom = spacing + 'px';
        console.log('通过H5区域找到logo并设置间距为:', spacing + 'px');
      }
    });
  }
  
  console.log('所有H5区域Logo文字间距已调整为:', spacing + 'px');
}

// 获取当前区域Logo间距
function getCurrentHeroLogoSpacing() {
  // 只查找右侧H5内容区域内的区域，不包括左侧操作栏
  const canvas = document.getElementById('canvas');
  if (!canvas) {
    return 30; // 默认值
  }
  
  const firstSection = canvas.querySelector('.section');
  if (firstSection) {
    const computedStyle = getComputedStyle(firstSection);
    return parseInt(computedStyle.getPropertyValue('--logo-text-spacing')) || 30;
  }
  return 30; // 默认值
}



// 更新Logo间距控制
function updateLogoSpacing() {
  const spacingSlider = document.getElementById('logoSpacing');
  const spacingValue = document.getElementById('logoSpacingValue');
  
  console.log('updateLogoSpacing被调用');
  console.log('spacingSlider:', spacingSlider);
  console.log('spacingValue:', spacingValue);
  
  if (spacingSlider && spacingValue) {
    const spacing = parseInt(spacingSlider.value);
    spacingValue.textContent = spacing;
    console.log('调用controlHeroLogoSpacing，间距值:', spacing);
    controlHeroLogoSpacing(spacing);
  } else {
    console.error('找不到间距控制元素');
  }
}



// 初始化间距控制
function initializeSpacingControls() {
  console.log('初始化间距控制...');
  const currentSpacing = getCurrentHeroLogoSpacing();
  const spacingSlider = document.getElementById('logoSpacing');
  const spacingValue = document.getElementById('logoSpacingValue');
  
  console.log('当前间距:', currentSpacing);
  console.log('spacingSlider:', spacingSlider);
  console.log('spacingValue:', spacingValue);
  
  if (spacingSlider && spacingValue) {
    spacingSlider.value = currentSpacing;
    spacingValue.textContent = currentSpacing;
    console.log('间距控制初始化完成');
  } else {
    console.error('间距控制元素未找到');
  }
  

  
  // 添加全局测试函数
  window.testSpacingControl = function(spacing) {
    console.log('测试间距控制，设置间距为:', spacing);
    controlHeroLogoSpacing(spacing);
  };
  
  window.getCurrentSpacing = function() {
    const current = getCurrentHeroLogoSpacing();
    console.log('当前间距:', current);
    return current;
  };
  

  

  

  
  console.log('已添加全局测试函数: testSpacingControl(spacing), getCurrentSpacing(), testHeightControl(height), getCurrentHeight()');
  
  // 添加背景图片裁切功能测试
  window.testBackgroundCrop = function(sectionId) {
    console.log('=== 测试背景图片裁切功能 ===');
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      console.log('区域ID:', sectionId);
      console.log('区域类型:', section.type);
      console.log('背景图片存在:', !!section.backgroundImage);
      console.log('背景设置:', section.backgroundSettings);
      console.log('裁切手柄存在:', !!document.querySelector(`[data-id="${sectionId}"] .background-crop-handle`));
    }
    console.log('==============================');
  };
  
  // 测试所有区域的背景图片裁切功能
  window.testAllSectionsCrop = function() {
    console.log('=== 测试所有区域的背景图片裁切功能 ===');
    contentSections.forEach((section, index) => {
      console.log(`区域 ${index + 1}:`, {
        id: section.id,
        type: section.type,
        title: section.title,
        hasBackground: !!section.backgroundImage,
        hasCropHandle: !!document.querySelector(`[data-id="${section.id}"] .background-crop-handle`)
      });
    });
    console.log('==========================================');
  };
  
  console.log('已添加背景图片裁切功能测试: testBackgroundCrop(sectionId), testAllSectionsCrop()');
  
  // 演示所有区域的背景图片裁切功能
  window.demoAllSectionsCrop = function() {
    console.log('=== 背景图片裁切功能演示 ===');
    console.log('功能特性:');
    console.log('1. 所有区域类型都支持背景图片裁切');
    console.log('   - Hero区域 (hero)');
    console.log('   - 段落区域 (paragraph)');
    console.log('   - 激励区域 (incentive)');
    
    console.log('   - 合并区域 (merged)');
    console.log('2. 背景图片自动顶部对齐，宽度100%');
    console.log('3. 拖拽底部手柄调整裁切高度');
    console.log('4. 实时预览裁切效果');
    console.log('5. 自动保存裁切状态');
    console.log('');
    console.log('使用方法:');
    console.log('1. 点击任意区域的背景上传按钮');
    console.log('2. 选择图片文件');
    console.log('3. 拖拽底部蓝色手柄调整高度');
    console.log('4. 实时查看裁切效果');
    console.log('==============================');
  };
  
  console.log('已添加演示函数: demoAllSectionsCrop()');
  
  // 测试自定义字体大小功能
  window.testCustomFontSize = function() {
    console.log('=== 自定义字体大小功能测试 ===');
    console.log('功能特性:');
    console.log('1. 主标题: 24px - 120px + 自定义输入 (最大200px)');
    console.log('2. 副标题: 14px - 48px + 自定义输入 (最大150px)');
    console.log('3. 区域标题: 16px - 56px + 自定义输入 (最大150px)');
    console.log('4. 区域内容: 12px - 48px + 自定义输入 (最大120px)');
    console.log('');
    console.log('使用方法:');
    console.log('1. 选择任意区域的字体大小下拉菜单');
    console.log('2. 选择"自定义"选项');
    console.log('3. 输入框会自动显示');
    console.log('4. 输入自定义字号并回车');
    console.log('5. 实时看到字体大小变化');
    console.log('==============================');
  };
  
  console.log('已添加自定义字体大小测试: testCustomFontSize()');
  
  // 测试右侧面板功能
  window.testRightPanel = function() {
    console.log('=== 右侧面板功能测试 ===');
    console.log('功能特性:');
    console.log('1. 面板移到右侧，不占用区域位置');
    console.log('2. 固定位置，始终可见');
    console.log('3. 带标题栏和关闭按钮');
    console.log('4. 支持滚动，适应内容高度');
    console.log('5. 美观的阴影和动画效果');
    console.log('');
    console.log('使用方法:');
    console.log('1. 点击任意区域进入编辑模式');
    console.log('2. 面板自动显示在右侧');
    console.log('3. 点击关闭按钮隐藏面板');
    console.log('4. 面板不会影响区域布局');
    console.log('==============================');
  };
  
  console.log('已添加右侧面板测试: testRightPanel()');
  
  // 文字位置控制函数
  window.changeTitlePosition = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.titleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[onchange*="changeTitlePosition"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  // 实时更新主标题位置（用于oninput事件）
  window.updateTitlePositionRealTime = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.titleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[oninput*="updateTitlePositionRealTime"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  window.changeSubtitlePosition = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.subtitleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[onchange*="changeSubtitlePosition"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  // 实时更新副标题位置（用于oninput事件）
  window.updateSubtitlePositionRealTime = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.subtitleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[oninput*="updateSubtitlePositionRealTime"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  window.changeSectionTitlePosition = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.sectionTitleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[onchange*="changeSectionTitlePosition"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  // 实时更新区域标题位置（用于oninput事件）
  window.updateSectionTitlePositionRealTime = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.sectionTitleTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[oninput*="updateSectionTitlePositionRealTime"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  window.changeSectionContentPosition = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.sectionContentTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[onchange*="changeSectionContentPosition"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  // 实时更新区域内容位置（用于oninput事件）
  window.updateSectionContentPositionRealTime = function(sectionId, offset) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      section.sectionContentTopOffset = parseInt(offset);
      applySectionStyles(sectionId);
      
      // 更新面板中的显示值
      const positionValue = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"] .position-controls input[oninput*="updateSectionContentPositionRealTime"] + .position-value`);
      if (positionValue) {
        positionValue.textContent = offset + 'px';
      }
    }
  };
  
  console.log('已添加文字位置控制函数: changeTitlePosition, changeSubtitlePosition, changeSectionTitlePosition, changeSectionContentPosition');
  
  // 添加滑块事件阻止传播
  document.addEventListener('DOMContentLoaded', function() {
    // 为所有滑块添加事件阻止传播
    document.addEventListener('mousedown', function(e) {
      if (e.target.classList.contains('position-slider')) {
        e.stopPropagation();
      }
    });
    
    document.addEventListener('mousemove', function(e) {
      if (e.target.classList.contains('position-slider')) {
        e.stopPropagation();
      }
    });
    
    document.addEventListener('mouseup', function(e) {
      if (e.target.classList.contains('position-slider')) {
        e.stopPropagation();
      }
    });
  });
  
  // 测试文字位置控制功能
  window.testTextPositionControl = function() {
    console.log('=== 文字位置控制功能测试 ===');
    console.log('功能特性:');
    console.log('1. 支持所有文字元素的上下位置调整');
    console.log('   - Hero区域: 主标题、副标题');
    console.log('   - 普通区域: 标题、内容');
    console.log('2. 位置范围: -500px 到 +500px（无限制）');
    console.log('3. 实时预览: 拖拽滑块时实时看到效果');
    console.log('4. 左右位置: 保持固定，只调整上下位置');
    console.log('5. 数据保存: 位置设置自动保存');
    console.log('6. 面板稳定: 拖动时面板不会消失');
    console.log('');
    console.log('使用方法:');
    console.log('1. 点击任意区域进入编辑模式');
    console.log('2. 在右侧面板找到"文字位置"区域');
    console.log('3. 拖拽滑块调整对应文字元素的上下位置');
    console.log('4. 实时查看文字位置变化');
    console.log('5. 位置设置自动保存');
    console.log('6. 面板会一直保持显示状态');
    console.log('==============================');
  };
  
  console.log('已添加文字位置控制测试: testTextPositionControl()');
  
  // 确保编辑样式按钮不可编辑
  window.ensureButtonsNotEditable = function() {
    // 找到所有编辑样式按钮和其他功能按钮
    const functionButtons = document.querySelectorAll(`
      button:contains("编辑样式"),
      button:contains("📝"),
      button:contains("🎨"),
      button:contains("🗑️"),
      button:contains("📋"),
      .toolbar-btn,
      .close-btn,
      .reset-btn,
      .done-btn,
      button[onclick*="showParagraphStyleEditor"],
      button[onclick*="showTitleBarEditor"],
      button[onclick*="showGradientEditor"]
    `);
    
    functionButtons.forEach(button => {
      button.contentEditable = false;
      button.setAttribute('contenteditable', 'false');
      button.style.cursor = 'pointer';
      button.style.userSelect = 'none';
      button.style.webkitUserSelect = 'none';
      button.style.mozUserSelect = 'none';
      button.style.msUserSelect = 'none';
    });
    
    console.log('已确保功能按钮不可编辑');
  };
  
  // 页面加载时执行
  document.addEventListener('DOMContentLoaded', function() {
    ensureButtonsNotEditable();
  });
  
  console.log('已添加按钮编辑保护: ensureButtonsNotEditable()');
  
  // 测试按钮编辑问题修复
  window.testButtonEditFix = function() {
    console.log('=== 按钮编辑问题修复测试 ===');
    console.log('修复内容:');
    console.log('1. 为标题栏创建独立的文本容器');
    console.log('2. 排除编辑样式按钮的可编辑性');
    console.log('3. 排除其他功能按钮的可编辑性');
    console.log('4. 确保文字编辑在正确的内容区域');
    console.log('5. 防止功能按钮被误编辑');
    console.log('6. 修改HTML生成逻辑，预先包含文本容器');
    console.log('7. 确保按钮不会进入文本容器');
    console.log('');
    console.log('测试步骤:');
    console.log('1. 点击任意区域进入编辑模式');
    console.log('2. 删除默认文字（如"团队介绍"）');
    console.log('3. 重新输入文字');
    console.log('4. 确认文字出现在正确的内容区域，而不是按钮中');
    console.log('5. 确认编辑样式按钮不可编辑');
    console.log('6. 确认标题栏有独立的文本编辑区域');
    console.log('7. 确认文字从"团"字位置开始显示');
    console.log('==============================');
  };
  
  console.log('已添加按钮编辑修复测试: testButtonEditFix()');
  
  // 测试区域操作功能移除
  window.testRemoveAreaOperations = function() {
    console.log('=== 区域操作功能移除测试 ===');
    console.log('已移除的功能:');
    console.log('1. 左侧分栏中的"区域操作"部分');
    console.log('2. 复制区域按钮（通过enableSectionSelection）');
    console.log('3. 删除区域按钮（通过enableSectionSelection）');
    console.log('4. 点击复制模式按钮');
    console.log('5. 区域合并模式按钮');
    console.log('6. 相关的JavaScript函数');
    console.log('');
    console.log('保留的功能:');
    console.log('1. 间距控制中的"选中区域间距控制"');
    console.log('2. 每个区域工具栏中的删除和复制按钮');
    console.log('3. 所有其他编辑功能');
    console.log('==============================');
  };
  
  console.log('已添加区域操作移除测试: testRemoveAreaOperations()');
  
  // 移除logo阴影和边框效果
  window.removeLogoEffects = function(sectionId) {
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    if (!sectionElement) return;
    
    const logoImg = sectionElement.querySelector('.logo img');
    if (logoImg && (logoImg.src.includes('data:image/jpeg') || 
                    logoImg.src.includes('data:image/png') || 
                    logoImg.src.includes('data:image/gif') || 
                    logoImg.src.includes('data:image/webp') || 
                    logoImg.src.includes('data:image/bmp') || 
                    logoImg.src.includes('data:image/tiff'))) {
      // 实际上传的logo图片，移除阴影和边框
      logoImg.style.setProperty('box-shadow', 'none', 'important');
      logoImg.style.setProperty('border', 'none', 'important');
      logoImg.style.setProperty('border-radius', '0', 'important');
      logoImg.style.setProperty('outline', 'none', 'important');
      console.log('已移除logo阴影和边框效果');
    }
  };
  
  // 测试logo效果移除
  window.testLogoEffects = function() {
    console.log('=== Logo效果移除测试 ===');
    console.log('功能说明:');
    console.log('1. 占位符logo显示阴影和虚线边框');
    console.log('2. 实际上传的logo图片不显示阴影和边框');
    console.log('3. 自动检测logo类型并应用相应样式');
    console.log('4. 使用!important强制移除边框效果');
    console.log('5. 支持JavaScript动态样式设置');
    console.log('');
    console.log('修复内容:');
    console.log('- 使用CSS !important强制移除边框');
    console.log('- 使用JavaScript setProperty强制设置样式');
    console.log('- 添加多重CSS选择器确保覆盖');
    console.log('- 区分占位符和实际logo图片');
    console.log('==============================');
  };
  
  console.log('已添加logo效果管理: removeLogoEffects(), testLogoEffects()');
  
  // 调试logo src的函数
  window.debugLogoSource = function() {
    const logoImages = document.querySelectorAll('.logo img');
    console.log('=== Logo源调试 ===');
    logoImages.forEach((img, index) => {
      console.log(`Logo ${index + 1}:`, img.src.substring(0, 50) + '...');
      console.log('是否包含svg:', img.src.includes('data:image/svg+xml'));
      console.log('是否包含base64:', img.src.includes('base64'));
      console.log('当前边框样式:', window.getComputedStyle(img).border);
      console.log('---');
    });
  };
  
  console.log('已添加logo调试函数: debugLogoSource()');
  
  // 强制移除所有logo边框的函数
  window.forceRemoveAllLogoBorders = function() {
    const logoImages = document.querySelectorAll('.logo img');
    logoImages.forEach((img, index) => {
      const src = img.src;
      if (src.includes('data:image/jpeg') || 
          src.includes('data:image/png') || 
          src.includes('data:image/gif') || 
          src.includes('data:image/webp') || 
          src.includes('data:image/bmp') || 
          src.includes('data:image/tiff')) {
        img.style.setProperty('box-shadow', 'none', 'important');
        img.style.setProperty('border', 'none', 'important');
        img.style.setProperty('border-radius', '0', 'important');
        img.style.setProperty('outline', 'none', 'important');
        console.log(`强制移除Logo ${index + 1} 的边框`);
      }
    });
  };
  
  console.log('已添加强制移除logo边框函数: forceRemoveAllLogoBorders()');
  

  

  
  // 导出前处理函数 - 确保所有素材正确显示
  window.prepareForExport = function() {
    console.log('准备导出，处理所有素材...');
    
    // 确保所有图片都已加载
    const images = document.querySelectorAll('img');
    images.forEach(img => {
      if (img.complete === false) {
        console.log('等待图片加载:', img.src);
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }
    });
    
    // 确保所有SVG正确渲染
    const svgs = document.querySelectorAll('svg');
    svgs.forEach(svg => {
      // 确保SVG有正确的尺寸
      if (!svg.getAttribute('width') && !svg.style.width) {
        svg.style.width = '100%';
      }
      if (!svg.getAttribute('height') && !svg.style.height) {
        svg.style.height = 'auto';
      }
    });
    
    // 处理SVG图片（data:image/svg+xml）
    const svgImages = document.querySelectorAll('img[src*="data:image/svg+xml"]');
    svgImages.forEach(img => {
      console.log('处理SVG图片:', img.src.substring(0, 50) + '...');
      // 确保SVG图片可见
      img.style.display = 'block';
      img.style.visibility = 'visible';
      img.style.opacity = '1';
    });
    
    // 确保所有浮动图片正确显示
    const floatingImages = document.querySelectorAll('.floating-image');
    floatingImages.forEach(img => {
      if (img.style.display === 'none') {
        img.style.display = 'block';
      }
    });
    
    // 移除所有可能影响导出的样式
    const canvas = document.getElementById('canvas');
    if (canvas) {
      // 确保canvas本身没有影响导出的样式
      canvas.style.transform = 'none';
      canvas.style.filter = 'none';
      canvas.style.backdropFilter = 'none';
    }
    
    console.log('导出准备完成');
  };
  
  console.log('已添加导出准备函数: prepareForExport()');
  
  // 测试导出函数 - 用于调试
  window.testExport = function() {
    console.log('=== 测试导出功能 ===');
    
    const canvas = document.getElementById('canvas');
    if (!canvas) {
      console.error('找不到canvas元素');
      return;
    }
    
    console.log('Canvas元素:', canvas);
    console.log('Canvas内容:', canvas.innerHTML);
    console.log('Canvas样式:', canvas.style.cssText);
    console.log('Canvas尺寸:', {
      offsetWidth: canvas.offsetWidth,
      offsetHeight: canvas.offsetHeight,
      scrollWidth: canvas.scrollWidth,
      scrollHeight: canvas.scrollHeight,
      clientWidth: canvas.clientWidth,
      clientHeight: canvas.clientHeight
    });
    
    // 检查是否有内容
    const sections = canvas.querySelectorAll('.section');
    console.log('区域数量:', sections.length);
    sections.forEach((section, index) => {
      console.log(`区域 ${index + 1}:`, {
        text: section.textContent.substring(0, 50) + '...',
        style: section.style.cssText,
        visible: section.offsetWidth > 0 && section.offsetHeight > 0
      });
    });
    
    // 尝试简单的html2canvas
    html2canvas(canvas, {
      scale: 1,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: true
    }).then(canvas => {
      console.log('测试导出成功，尺寸:', canvas.width, 'x', canvas.height);
      
      // 检查是否有内容
      const ctx = canvas.getContext('2d');
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hasContent = imageData.data.some(pixel => pixel !== 0);
      console.log('Canvas有内容:', hasContent);
      
      if (hasContent) {
        // 创建测试下载
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'test_export.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        console.log('测试图片已下载');
      } else {
        console.error('测试导出的canvas是空的！');
      }
    }).catch(error => {
      console.error('测试导出失败:', error);
    });
  };
  
  console.log('已添加测试导出函数: testExport()');
  
  // 计算字体宽度函数
  window.calculateFontWidth = function(text, fontSize, fontFamily) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    context.font = `${fontSize}px ${fontFamily || 'Arial'}`;
    const metrics = context.measureText(text);
    return Math.ceil(metrics.width);
  };
  
  // 重新计算字体宽度
  window.recalculateFontWidth = function() {
    const editor = document.querySelector('.title-bar-inline-editor');
    if (!editor) return;
    
    const sectionId = editor.getAttribute('data-section-id');
    const section = contentSections.find(s => s.id === sectionId);
    if (!section) return;
    
    // 获取当前标题文本
    const titleText = section.title || '标题文字';
    const fontSize = document.getElementById('fontSize')?.value || 26;
    const fontFamily = 'Arial'; // 可以根据需要调整
    
    // 计算字体宽度
    const fontWidth = calculateFontWidth(titleText, fontSize, fontFamily);
    
    // 更新显示
    const currentFontWidthElement = document.getElementById('currentFontWidth');
    if (currentFontWidthElement) {
      currentFontWidthElement.textContent = `${fontWidth}px`;
    }
    
    // 如果当前是自动宽度模式，应用新的宽度
    const widthTypeSelect = document.getElementById('widthType');
    if (widthTypeSelect && widthTypeSelect.value === 'auto') {
      applyAutoWidth(sectionId, fontWidth);
    }
  };
  
  // 应用自动宽度
  window.applyAutoWidth = function(sectionId, fontWidth) {
    const section = contentSections.find(s => s.id === sectionId);
    if (!section) return;
    
    // 添加一些内边距
    const padding = parseInt(document.getElementById('padding')?.value || 10);
    const totalWidth = fontWidth + (padding * 2);
    
    // 更新标题栏样式
    const titleElement = document.querySelector(`[data-id="${sectionId}"] .section-title-bar, [data-id="${sectionId}"] .content-title`);
    if (titleElement) {
      titleElement.style.width = `${totalWidth}px`;
      titleElement.style.minWidth = `${totalWidth}px`;
      titleElement.style.maxWidth = `${totalWidth}px`;
    }
    
    console.log(`应用自动宽度: ${totalWidth}px (字体宽度: ${fontWidth}px + 内边距: ${padding * 2}px)`);
  };
  
  console.log('已添加字体宽度计算函数: calculateFontWidth(), recalculateFontWidth(), applyAutoWidth()');
}

// 上传背景图片 - 作为背景在最底层显示，支持裁切功能
function uploadBackgroundImage(sectionId, input) {
  const file = input.files[0];
  if (!file) return;
  
  // 验证文件类型
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    return;
  }
  
  // 验证文件大小（限制为10MB）
  if (file.size > 10 * 1024 * 1024) {
    alert('背景图片文件大小不能超过10MB');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = function(e) {
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      console.log('上传背景图片到区域:', sectionId, '区域类型:', section.type);
      
      // 创建图片对象来获取尺寸
      const img = new Image();
      img.onload = function() {
        const imageWidth = img.naturalWidth;
        const imageHeight = img.naturalHeight;
        
        console.log('背景图片尺寸:', imageWidth, 'x', imageHeight);
        
        // 设置背景图片
        section.backgroundImage = e.target.result;
        
        // 计算背景图片的缩放设置
        const canvas = document.getElementById('canvas');
        const canvasWidth = canvas ? canvas.offsetWidth : 1125; // 默认画布宽度
        
        // 判断是否需要等比例缩放
        let backgroundSize;
        if (imageWidth > canvasWidth) {
          // 图片宽度大于画布宽度，需要等比例缩小
          const scaleRatio = canvasWidth / imageWidth;
          const scaledHeight = Math.round(imageHeight * scaleRatio);
          backgroundSize = `${canvasWidth}px ${scaledHeight}px`;
          console.log('图片需要等比例缩小，缩放比例:', scaleRatio, '缩放后尺寸:', canvasWidth, 'x', scaledHeight);
        } else {
          // 图片宽度小于等于画布宽度，使用原始尺寸
          backgroundSize = `${imageWidth}px ${imageHeight}px`;
          console.log('图片使用原始尺寸:', imageWidth, 'x', imageHeight);
        }
        
        // 初始化背景图片设置 - 始终顶部对齐，宽度100%
        section.backgroundSettings = {
          size: '100% auto', // 宽度100%，高度自动
          position: 'top center', // 始终顶部对齐
          repeat: 'no-repeat',
          attachment: 'scroll',
          originalWidth: imageWidth,
          originalHeight: imageHeight,
          canvasWidth: canvasWidth,
          cropHeight: null // 初始裁切高度为空
        };
        
        // 应用样式，确保背景图片在最底层
        applySectionStyles(sectionId);
        
        // 更新裁切手柄样式（如果已存在）
        const existingHandle = document.querySelector(`[data-id="${sectionId}"] .background-crop-handle`);
        if (existingHandle) {
          // 更新手柄样式以匹配背景图片
          existingHandle.style.background = 'linear-gradient(to bottom, transparent, rgba(74, 141, 248, 0.3))';
          existingHandle.style.borderBottom = '2px solid #4a8df8';
        }
        
        console.log('背景图片上传完成，裁切功能已更新');
      };
      
      img.onerror = function() {
        alert('图片加载失败，请重试');
      };
      
      img.src = e.target.result;
    }
  };
  
  reader.onerror = function() {
    alert('图片读取失败，请重试');
  };
  
  reader.readAsDataURL(file);
  input.value = ''; // 清空input
}

// 添加裁切手柄
function addCropHandle(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 如果没有背景图片，也允许添加裁切手柄来调整区域高度
  const hasBackgroundImage = section.backgroundImage;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 移除现有的裁切手柄
  const existingHandle = sectionElement.querySelector('.background-crop-handle');
  if (existingHandle) {
    existingHandle.remove();
  }
  
  // 创建裁切手柄
  const cropHandle = document.createElement('div');
  cropHandle.className = 'background-crop-handle';
  
  // 设置无视觉提示的样式
  const handleStyle = `
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 10px;
    background: transparent;
    border-bottom: none;
    cursor: ns-resize;
    z-index: 100;
    transition: all 0.15s ease;
    /* 确保手柄位置稳定 */
    transform-origin: bottom center;
  `;
  
  cropHandle.style.cssText = handleStyle;
  
  // 添加拖拽功能 - 优化版本
  let isDraggingCrop = false;
  let startY, startHeight;
  let animationFrameId = null;
  let updateTimeout = null;
  
  // 无视觉提示的样式变量
  const dragStyle = 'transparent';
  const normalStyle = 'transparent';
  const hoverStyle = 'transparent';
  const borderColor = 'transparent';
  
  // 缓存DOM元素引用
  const heightSlider = document.getElementById('heroHeight');
  const heightInput = document.getElementById('heroHeightInput');
  const heightValue = document.getElementById('heroHeightValue');
  
  // 优化的高度更新函数 - 修复倾斜bug
  function updateHeight(newHeight) {
    // 使用 requestAnimationFrame 确保流畅的动画
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
    }
    
    animationFrameId = requestAnimationFrame(() => {
      try {
        // 确保高度是整数，避免小数点导致的倾斜
        const roundedHeight = Math.round(newHeight);
        
        // 批量更新样式，减少重排
        const currentHeight = sectionElement.offsetHeight;
        if (Math.abs(currentHeight - roundedHeight) > 0) { // 移除1px的容差，确保精确更新
          // 关键修复：确保区域不会发生变形
          sectionElement.style.height = roundedHeight + 'px';
          sectionElement.style.setProperty('--hero-height', roundedHeight + 'px');
          
          // 确保区域保持正确的形状，防止倾斜
          sectionElement.style.transform = 'none'; // 移除任何可能的transform
          sectionElement.style.skew = 'none'; // 移除任何可能的skew
          sectionElement.style.rotate = 'none'; // 移除任何可能的rotate
          sectionElement.style.width = '100%'; // 确保宽度不变
          sectionElement.style.maxWidth = 'none'; // 移除最大宽度限制
          sectionElement.style.minWidth = 'auto'; // 移除最小宽度限制
          
          // 简化背景图片设置，避免额外视觉效果
          // 确保只处理canvas内的section
          if (section.backgroundImage && sectionElement.closest('#canvas')) {
            sectionElement.style.backgroundSize = '100% auto'; // 强制宽度100%，高度自动
          }
          
          // 关键修复：确保区域内容布局正确
          // 确保只处理canvas内的section
          if (sectionElement.closest('#canvas')) {
            sectionElement.style.width = '1125px'; // 强制固定宽度
          }
          
          // 简化子元素处理，避免额外视觉效果
          // 确保只处理canvas内的section
          if (sectionElement.closest('#canvas')) {
            const children = sectionElement.children;
            for (let i = 0; i < children.length; i++) {
              const child = children[i];
              if (child.classList.contains('background-crop-handle')) continue; // 跳过裁切手柄
              
              // 只移除可能导致倾斜的transform
              child.style.transform = 'none';
            }
          }
          
          // 保存新高度到section数据
          if (section.backgroundSettings) {
            section.backgroundSettings.cropHeight = roundedHeight;
          }
        }
        
        // 防抖更新控制面板
        if (updateTimeout) {
          clearTimeout(updateTimeout);
        }
        
        updateTimeout = setTimeout(() => {
          try {
            if (heightSlider && heightSlider.value != roundedHeight) heightSlider.value = roundedHeight;
            if (heightInput && heightInput.value != roundedHeight) heightInput.value = roundedHeight;
            if (heightValue && heightValue.textContent != roundedHeight) heightValue.textContent = roundedHeight;
          } catch (error) {
            console.warn('更新控制面板时出错:', error);
          }
        }, 8); // 提高更新频率到120fps
      } catch (error) {
        console.warn('更新高度时出错:', error);
      }
    });
  }
  
  cropHandle.addEventListener('mousedown', (e) => {
    isDraggingCrop = true;
    startY = e.clientY;
    startHeight = sectionElement.offsetHeight;
    
    // 记录当前拖拽的区域ID，用于后续修复CSS变量
    window.currentDraggedSectionId = sectionId;
    
    // 禁用文本选择，提升拖拽体验
    document.body.classList.add('dragging');
    
    e.preventDefault();
    e.stopPropagation();
    
    // 记录鼠标在手柄内的相对位置，避免手柄高度变化影响
    const handleRect = cropHandle.getBoundingClientRect();
    const relativeY = e.clientY - handleRect.top;
    
    // 保持透明样式，无视觉反馈
    cropHandle.style.background = 'transparent';
    cropHandle.style.borderBottom = 'none';
    // 不改变手柄高度，避免影响鼠标位置计算
    // cropHandle.style.height = '15px';
    
    // 关键修复：确保手柄始终在底部，不受区域高度变化影响
    cropHandle.style.position = 'absolute';
    cropHandle.style.bottom = '0';
    cropHandle.style.left = '0';
    cropHandle.style.right = '0';
    
    // 关键修复：确保区域在拖拽开始时形状正确
    // 确保只处理canvas内的section
    if (sectionElement.closest('#canvas')) {
      sectionElement.style.transform = 'none';
      sectionElement.style.width = '1125px'; // 强制固定宽度
    }
    
    // 性能监控
    if (window.DEBUG_DRAG) {
      console.log('开始拖拽调整高度:', sectionId, '初始高度:', startHeight, '起始Y:', startY, '相对Y:', relativeY);
    }
  });
  
  // 使用节流优化 mousemove 事件 - 修复倾斜bug
  let lastMoveTime = 0;
  const throttleDelay = 8; // 提高频率到120fps，减少倾斜感
  
  document.addEventListener('mousemove', (e) => {
    if (!isDraggingCrop) return;
    
    const now = Date.now();
    if (now - lastMoveTime < throttleDelay) return;
    lastMoveTime = now;
    
    // 使用更精确的鼠标位置计算 - 修复倾斜bug
    const currentY = e.clientY;
    const deltaY = (currentY - startY) / __cz();
    const newHeight = Math.max(200, startHeight + deltaY); // 最小高度200px
    
    // 性能监控
    if (window.DEBUG_DRAG) {
      console.log('拖拽中:', '当前Y:', currentY, 'deltaY:', deltaY, '新高度:', newHeight);
      
      // 检查区域形状
      const shapeInfo = window.checkSectionShape(sectionId);
      if (shapeInfo && (shapeInfo.isSkewed || shapeInfo.isDeformed)) {
        console.warn('检测到区域倾斜或变形，正在修复...');
        // 立即修复倾斜和变形
        // 确保只处理canvas内的section
        if (sectionElement.closest('#canvas')) {
          sectionElement.style.transform = 'none';
          sectionElement.style.width = '1125px';
        }
      }
      
      // 检查页面布局
      const layoutInfo = window.checkPageLayout();
      if (layoutInfo && (layoutInfo.canvas.deformed || layoutInfo.wrapper.deformed)) {
        console.warn('检测到页面布局变形，正在修复...');
        // 修复canvas和wrapper
        const canvas = document.getElementById('canvas');
        const canvasWrapper = document.querySelector('.canvas-wrapper');
        if (canvas) {
          canvas.style.transform = 'none';
          canvas.style.width = '1125px';
        }
        if (canvasWrapper) {
          canvasWrapper.style.transform = 'none';
        }
      }
    }
    
    updateHeight(newHeight);
  });
  
  document.addEventListener('mouseup', () => {
    if (isDraggingCrop) {
      isDraggingCrop = false;
      
      // 恢复文档样式
      document.body.classList.remove('dragging');
      
      // 保持透明样式
      cropHandle.style.background = 'transparent';
      cropHandle.style.borderBottom = 'none';
      // 确保手柄高度恢复
      cropHandle.style.height = '10px';
      
      // 最终确保区域形状正确
      // 确保只处理canvas内的section
      if (sectionElement.closest('#canvas')) {
        sectionElement.style.transform = 'none';
        sectionElement.style.width = '1125px'; // 强制固定宽度
      }
      
      // 清理动画帧
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      
      // 清理定时器
      if (updateTimeout) {
        clearTimeout(updateTimeout);
        updateTimeout = null;
      }
      
      // 性能监控
      if (window.DEBUG_DRAG) {
        console.log('裁切完成，新高度:', sectionElement.offsetHeight + 'px');
      }
    }
  });
  
  // 保持透明样式，无悬停效果
  cropHandle.addEventListener('mouseenter', () => {
    if (!isDraggingCrop) {
      cropHandle.style.background = 'transparent';
      // 移除高度变化，避免倾斜
      // cropHandle.style.height = '12px';
    }
  });
  
  cropHandle.addEventListener('mouseleave', () => {
    if (!isDraggingCrop) {
      cropHandle.style.background = 'transparent';
      // 确保高度恢复
      cropHandle.style.height = '10px';
    }
  });
  
  // 添加到区域元素
  sectionElement.appendChild(cropHandle);
  
  console.log('裁切手柄已添加到区域:', sectionId);

// 添加调试提示
console.log('=== 调试提示 ===');
console.log('如果拖拽时出现倾斜问题，请在控制台执行以下命令：');
console.log('1. window.DEBUG_DRAG = true  // 启用拖拽调试');
console.log('2. window.checkSectionShape("section-1")  // 检查特定区域');
console.log('3. window.checkPageLayout()  // 检查页面布局');
console.log('4. window.debugEditStyle()  // 调试编辑样式功能');
}

// 移除裁切手柄
function removeCropHandle(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const cropHandle = sectionElement.querySelector('.background-crop-handle');
    if (cropHandle) {
      cropHandle.remove();
      console.log('裁切手柄已移除:', sectionId);
    }
  }
}

// 清理背景图片
function clearBackgroundImage(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    // 清除背景图片数据
    section.backgroundImage = null;
    section.backgroundSettings = null;
    
    // 移除裁切手柄
    removeCropHandle(sectionId);
    
    // 重新应用样式
    applySectionStyles(sectionId);
    
    console.log('背景图片已清理:', sectionId);
  }
}

// 获取当前选中的区域ID
function getSelectedSectionId() {
  const selectedSection = document.querySelector('.section.selected, .hero.selected');
  if (selectedSection) {
    return selectedSection.getAttribute('data-id');
  }
  
  // 如果没有选中的区域，尝试获取第一个区域
  const firstSection = document.querySelector('.section, .hero');
  if (firstSection) {
    return firstSection.getAttribute('data-id');
  }
  
  return null;
}



// 测试合并区域背景图片状态
function testMergedSectionBackground(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section && section.type === 'merged') {
    console.log('=== 合并区域背景图片测试 ===');
    console.log('区域ID:', sectionId);
    console.log('背景图片存在:', !!section.backgroundImage);
    console.log('背景设置存在:', !!section.backgroundSettings);
    if (section.backgroundImage) {
      console.log('背景图片数据长度:', section.backgroundImage.length);
      console.log('背景图片数据前缀:', section.backgroundImage.substring(0, 50));
    }
    
    // 强制显示背景图片
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    if (sectionElement && section.backgroundImage) {
      sectionElement.style.backgroundImage = `url(${section.backgroundImage})`;
      sectionElement.style.backgroundSize = 'cover';
      sectionElement.style.backgroundPosition = 'top center'; // 顶对齐
      sectionElement.style.backgroundRepeat = 'no-repeat';
      sectionElement.style.zIndex = '0';
      console.log('强制应用背景图片样式，顶对齐');
    }
    
    console.log('=======================');
  }
}

// 改变背景颜色
function changeBackgroundColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    // 如果选择的是白色，设置为透明
    if (color === '#ffffff') {
      section.backgroundColor = 'transparent';
    } else {
    section.backgroundColor = color;
    }
    applySectionStyles(sectionId);
  }
}

// 改变字体
function changeFontFamily(sectionId, fontFamily) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.fontFamily = fontFamily;
    applySectionStyles(sectionId);
  }
}

// 改变字号
function changeFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.fontSize = fontSize;
    applySectionStyles(sectionId);
  }
}

// 改变文字对齐方式
function changeTextAlign(sectionId, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.textAlign = align;
    applySectionStyles(sectionId);
    
    // 更新对齐按钮状态
    const alignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn`);
    alignmentButtons.forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-align') === align) {
        btn.classList.add('active');
      }
    });
  }
}

// 改变主标题字体
function changeTitleFontFamily(sectionId, fontFamily) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.titleFontFamily = fontFamily;
    applySectionStyles(sectionId);
  }
}

// 改变主标题字号
function changeTitleFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.titleFontSize = fontSize;
    applySectionStyles(sectionId);
  }
  
  // 处理自定义字体大小输入框的显示/隐藏
  handleCustomFontSizeInput(sectionId, 'title');
}

// 改变主标题颜色
function changeTitleColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.titleColor = color;
    applySectionStyles(sectionId);
  }
}

// 改变副标题字体
function changeSubtitleFontFamily(sectionId, fontFamily) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.subtitleFontFamily = fontFamily;
    applySectionStyles(sectionId);
  }
}

// 改变副标题字号
function changeSubtitleFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.subtitleFontSize = fontSize;
    applySectionStyles(sectionId);
  }
  
  // 处理自定义字体大小输入框的显示/隐藏
  handleCustomFontSizeInput(sectionId, 'subtitle');
}

// 改变副标题颜色
function changeSubtitleColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.subtitleColor = color;
    applySectionStyles(sectionId);
  }
}

// 改变普通区域标题字体
function changeSectionTitleFontFamily(sectionId, fontFamily) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionTitleFontFamily = fontFamily;
    applySectionStyles(sectionId);
  }
}

// 改变普通区域标题字号
function changeSectionTitleFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionTitleFontSize = fontSize;
    applySectionStyles(sectionId);
  }
  
  // 处理自定义字体大小输入框的显示/隐藏
  handleCustomFontSizeInput(sectionId, 'sectionTitle');
}

// 改变普通区域标题颜色
function changeSectionTitleColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionTitleColor = color;
    applySectionStyles(sectionId);
  }
}

// 改变普通区域内容字体
function changeSectionContentFontFamily(sectionId, fontFamily) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionContentFontFamily = fontFamily;
    applySectionStyles(sectionId);
  }
}

// 改变普通区域内容字号
function changeSectionContentFontSize(sectionId, fontSize) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionContentFontSize = fontSize;
    applySectionStyles(sectionId);
  }
  
  // 处理自定义字体大小输入框的显示/隐藏
  handleCustomFontSizeInput(sectionId, 'content');
}

// 处理自定义字体大小输入框的显示/隐藏
function handleCustomFontSizeInput(sectionId, type) {
  const toolbar = document.querySelector(`.integrated-toolbar[data-section-id="${sectionId}"]`);
  if (!toolbar) return;
  
  let selectElement, inputElement;
  
  switch (type) {
    case 'title':
      selectElement = toolbar.querySelector('select[onchange*="changeTitleFontSize"]');
      inputElement = toolbar.querySelector('input[onchange*="changeTitleFontSize"]');
      break;
    case 'subtitle':
      selectElement = toolbar.querySelector('select[onchange*="changeSubtitleFontSize"]');
      inputElement = toolbar.querySelector('input[onchange*="changeSubtitleFontSize"]');
      break;
    case 'sectionTitle':
      selectElement = toolbar.querySelector('select[onchange*="changeSectionTitleFontSize"]');
      inputElement = toolbar.querySelector('input[onchange*="changeSectionTitleFontSize"]');
      break;
    case 'content':
      selectElement = toolbar.querySelector('select[onchange*="changeSectionContentFontSize"]');
      inputElement = toolbar.querySelector('input[onchange*="changeSectionContentFontSize"]');
      break;
  }
  
  if (selectElement && inputElement) {
    if (selectElement.value === 'custom') {
      inputElement.style.display = 'inline-block';
      inputElement.focus();
    } else {
      inputElement.style.display = 'none';
    }
  }
}

// 改变普通区域内容颜色
function changeSectionContentColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionContentColor = color;
    applySectionStyles(sectionId);
  }
}

// 改变文字颜色（保留兼容性）
function changeTextColor(sectionId, color) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.textColor = color;
    applySectionStyles(sectionId);
  }
}

// 切换粗体
function toggleBold(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.fontWeight = section.fontWeight === 'bold' ? 'normal' : 'bold';
    applySectionStyles(sectionId);
    
    // 更新按钮状态
    const boldBtn = document.querySelector(`[data-id="${sectionId}"] .style-btn[onclick*="toggleBold"]`);
    if (boldBtn) {
      boldBtn.classList.toggle('active', section.fontWeight === 'bold');
    }
  }
}

// 切换斜体
function toggleItalic(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.fontStyle = section.fontStyle === 'italic' ? 'normal' : 'italic';
    applySectionStyles(sectionId);
    
    // 更新按钮状态
    const italicBtn = document.querySelector(`[data-id="${sectionId}"] .style-btn[onclick*="toggleItalic"]`);
    if (italicBtn) {
      italicBtn.classList.toggle('active', section.fontStyle === 'italic');
    }
  }
}

// 添加自由定位图片
function addFloatingImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = function(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        const imageId = 'floating-image-' + (++imageCounter);
        const imageData = {
          id: imageId,
          src: e.target.result,
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          zIndex: 10, // 默认在渐变背景之上，文字之下
          opacity: 1,
          objectFit: 'cover',
          borderRadius: 8,
          rotation: 0,
          scale: 1,
          name: file.name || '图片' + imageCounter,
          visible: true,
          locked: false,
          blendMode: 'normal',
          shadow: {
            enabled: false,
            x: 0,
            y: 0,
            blur: 0,
            color: '#000000',
            opacity: 0.3
          }
        };
        floatingImages.push(imageData);
        createFloatingImageElement(imageData);
        // 自动选中新图片：浮动工具条 + 右侧属性面板
        if (typeof window.quickSelect === 'function') {
          setTimeout(function () { window.quickSelect('floating', imageId); }, 50);
        } else {
          showLayerPanel();
          showImageEditor(imageId);
        }
      };
      reader.readAsDataURL(file);
    }
  };
  input.click();
}

// 创建自由定位图片元素
function createFloatingImageElement(imageData) {
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  
  const imageElement = document.createElement('div');
  imageElement.className = 'floating-image';
  imageElement.id = imageData.id;
  
  // 如果是Logo类型，添加特殊类名
  if (imageData.type === 'logo') {
    imageElement.classList.add('logo-image');
  }
  
  // 添加到全局层级管理器
  globalLayerManager.addLayer({
    id: imageData.id,
    name: imageData.name || (imageData.type === 'logo' ? 'Logo' : '图片'),
    type: imageData.type === 'logo' ? 'logo' : 'image',
    visible: imageData.visible !== false
  });
  
  // 应用所有样式属性
  applyImageStyles(imageElement, imageData);
  
  // 创建图片容器结构
  imageElement.innerHTML = `
    <div class="image-container">
      <img src="${imageData.src}" alt="${imageData.type === 'logo' ? 'Logo' : '浮动图片'}" style="width: 100%; height: 100%; object-fit: ${imageData.objectFit || 'contain'}; border-radius: ${imageData.borderRadius || 0}px;">
      <div class="image-resize-handles">
        <div class="resize-handle resize-handle-nw" data-handle="nw"></div>
        <div class="resize-handle resize-handle-ne" data-handle="ne"></div>
        <div class="resize-handle resize-handle-sw" data-handle="sw"></div>
        <div class="resize-handle resize-handle-se" data-handle="se"></div>
      </div>
    </div>
    <div class="image-controls-panel">
      <div class="control-buttons">
        <button class="edit-btn" onclick="handleEditBtnClick('${imageData.id}')" title="编辑">✎</button>
        <button class="delete-btn" onclick="handleDeleteBtnClick('${imageData.id}')" title="删除">×</button>
        <button class="bring-front-btn" onclick="handleBringFrontBtnClick('${imageData.id}')" title="置顶">↑</button>
        <button class="send-back-btn" onclick="handleSendBackBtnClick('${imageData.id}')" title="置底">↓</button>
        <button class="background-btn" onclick="handleBackgroundBtnClick('${imageData.id}')" title="设为背景">◉</button>
      </div>
    </div>
  `;
  
  // 添加拖拽功能
  makeImageDraggable(imageElement, imageData);
  
  // 添加调整大小功能
  makeImageResizable(imageElement, imageData);
  
  // 添加点击选择功能
  imageElement.addEventListener('click', function(e) {
    e.stopPropagation();
    console.log('图片被点击:', imageData.id);
    selectFloatingImage(imageData.id);
    // 如果点击的是图片本身（不是控制按钮），则显示编辑面板
    if (!e.target.closest('.image-controls-panel')) {
      showImageEditor(imageData.id);
    }
  });
  
  // 按钮事件现在通过onclick属性直接绑定
  
  canvas.appendChild(imageElement);
  
  // 强制修复层级
  setTimeout(() => {
    forceFixImageLayers();
  }, 50);
  
  // 调试控制面板
  setTimeout(() => {
    debugImageControls(imageData.id);
  }, 100);
}

// 使图片可拖拽
function makeImageDraggable(imageElement, imageData) {
  let isDragging = false;
  let startX, startY, startLeft, startTop;
  
  imageElement.addEventListener('mousedown', function(e) {
    if (e.target.closest('.image-controls-panel')) return;
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startLeft = parseInt(imageElement.style.left);
    startTop = parseInt(imageElement.style.top);
    
    imageElement.style.borderColor = '#667eea';
    imageElement.style.zIndex = '10';
    
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    
    const deltaX = (e.clientX - startX) / __cz();
    const deltaY = (e.clientY - startY) / __cz();
    
    imageElement.style.left = (startLeft + deltaX) + 'px';
    imageElement.style.top = (startTop + deltaY) + 'px';
  });
  
  document.addEventListener('mouseup', function() {
    if (isDragging) {
      isDragging = false;
      imageElement.style.borderColor = 'transparent';
      imageElement.style.zIndex = '10';
      
      // 更新图片数据
      imageData.x = parseInt(imageElement.style.left);
      imageData.y = parseInt(imageElement.style.top);
    }
  });
}

// 选择浮动图片
function selectFloatingImage(imageId) {
  // 清除其他图片的选择状态
  document.querySelectorAll('.floating-image').forEach(img => {
    img.style.borderColor = 'transparent';
    img.classList.remove('selected');
    // 隐藏调整大小手柄
    const resizeHandles = img.querySelector('.image-resize-handles');
    if (resizeHandles) {
      resizeHandles.style.display = 'none';
    }
  });
  
  // 选择当前图片
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    imageElement.style.borderColor = '#667eea';
    imageElement.classList.add('selected');
    // 显示调整大小手柄
    const resizeHandles = imageElement.querySelector('.image-resize-handles');
    if (resizeHandles) {
      resizeHandles.style.display = 'block';
    }
    
    // 确保控制面板可见
    const controlsPanel = imageElement.querySelector('.image-controls-panel');
    if (controlsPanel) {
      controlsPanel.style.opacity = '1';
      controlsPanel.style.transform = 'translateX(-50%) scale(1)';
      controlsPanel.style.pointerEvents = 'all';
    }
  }
}

// 删除浮动图片
function deleteFloatingImage(imageId) {
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    imageElement.remove();
    floatingImages = floatingImages.filter(img => img.id !== imageId);
  }
}

// 应用图片样式
function applyImageStyles(imageElement, imageData) {
  // 构建阴影样式
  let shadowStyle = '';
  if (imageData.shadow.enabled) {
    shadowStyle = `${imageData.shadow.x}px ${imageData.shadow.y}px ${imageData.shadow.blur}px ${imageData.shadow.color}`;
  }
  
  imageElement.style.cssText = `
    position: absolute;
    left: ${imageData.x}px;
    top: ${imageData.y}px;
    width: ${imageData.width}px;
    height: ${imageData.height}px;
    z-index: ${imageData.zIndex} !important;
    opacity: ${imageData.opacity};
    cursor: ${imageData.locked ? 'not-allowed' : 'move'};
    border: 2px dashed transparent;
    transition: border-color 0.3s;
    transform: rotate(${imageData.rotation}deg) scale(${imageData.scaleX}, ${imageData.scaleY});
    transform-origin: center;
    display: ${imageData.visible ? 'block' : 'none'};
    pointer-events: ${imageData.locked ? 'none' : 'auto'};
    mix-blend-mode: ${imageData.blendMode};
    filter: ${shadowStyle ? `drop-shadow(${shadowStyle})` : 'none'};
  `;
  
  // 确保控制面板始终在最上层
  const controlsPanel = imageElement.querySelector('.image-controls-panel');
  if (controlsPanel) {
    controlsPanel.style.zIndex = imageData.zIndex + 1000;
  }
  
  console.log(`应用图片样式: ${imageData.id}, zIndex: ${imageData.zIndex}`);
}

// 显示图片编辑器
function showImageEditor(imageId) {
  console.log('showImageEditor被调用:', imageId);
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) {
    console.error('找不到图片数据:', imageId);
    return;
  }
  
  console.log('找到图片数据:', imageData);
  
  // 清除其他图片的编辑状态
  clearImageEdit();
  
  // 选择当前图片
  selectFloatingImage(imageId);
  
  // 显示内联图层属性面板
  showInlineImageProperties(imageId);
  
  // 更新右侧面板的属性内容
  setTimeout(() => {
    updatePropertiesContent();
  }, 100);
}

// 显示内联图层属性面板
function showInlineImageProperties(imageId) {
  console.log('showInlineImageProperties被调用:', imageId);
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) {
    console.error('找不到图片数据:', imageId);
    return;
  }
  
  const imageElement = document.getElementById(imageId);
  if (!imageElement) {
    console.error('找不到图片DOM元素:', imageId);
    return;
  }
  
  // 先移除已存在的内联属性面板
  const existingPanel = document.getElementById('inlineImageProperties');
  if (existingPanel) {
    existingPanel.remove();
  }
  
  // 创建内联属性面板
  const propertiesPanel = document.createElement('div');
  propertiesPanel.className = 'inline-image-properties';
  propertiesPanel.id = 'inlineImageProperties';
  propertiesPanel.innerHTML = createInlinePropertiesHTML(imageData);
  
  // 将面板插入到canvas中
  const canvas = document.getElementById('canvas');
  canvas.appendChild(propertiesPanel);
  
  console.log('内联属性面板已创建:', propertiesPanel);
  
  // 绑定面板事件
  bindInlinePropertiesEvents(imageId);
  
  // 更新显示值
  updateInlineDisplayValues(imageId);
}

// 创建内联属性面板HTML
function createInlinePropertiesHTML(imageData) {
  const isLogo = imageData.type === 'logo';
  const title = isLogo ? 'Logo属性' : '图层属性';
  
  // 如果是Logo，获取section信息
  let logoSpacingControl = '';
  if (isLogo) {
    const sectionId = imageData.id.split('_')[1]; // 从logo_sectionId_timestamp中提取sectionId
    logoSpacingControl = `
        <div class="property-section">
          <h5>布局设置</h5>
          <div class="property-row">
            <label>文字间距:</label>
            <input type="range" id="logoSpacing" min="0" max="100" value="20" onchange="adjustLogoTextSpacing('${sectionId}', this.value)">
            <span id="logoSpacingValue">20px</span>
          </div>
        </div>
    `;
  }
  
  return `
    <div class="inline-image-properties">
      <div class="properties-header">
        <h4>${title} - ${imageData.name}</h4>
        <button onclick="closeInlineImageProperties()" class="close-btn">×</button>
      </div>
      
      <div class="properties-content">
        <div class="property-section">
          <h5>基本信息</h5>
          <div class="property-row">
            <label>图层名称:</label>
            <input type="text" id="inlineImageName" value="${imageData.name}" onchange="updateImageProperty('${imageData.id}', 'name', this.value)">
          </div>
          <div class="property-row">
            <label>可见性:</label>
            <input type="checkbox" id="inlineImageVisible" ${imageData.visible ? 'checked' : ''} onchange="updateImageProperty('${imageData.id}', 'visible', this.checked)">
            <span>显示图层</span>
          </div>
          <div class="property-row">
            <label>锁定:</label>
            <input type="checkbox" id="inlineImageLocked" ${imageData.locked ? 'checked' : ''} onchange="updateImageProperty('${imageData.id}', 'locked', this.checked)">
            <span>锁定图层</span>
          </div>
        </div>
        
        <div class="property-section">
          <h5>位置和大小</h5>
          <div class="property-row">
            <label>X坐标:</label>
            <input type="number" id="inlineImageX" value="${imageData.x}" onchange="updateImageProperty('${imageData.id}', 'x', this.value)">
            <label>Y坐标:</label>
            <input type="number" id="inlineImageY" value="${imageData.y}" onchange="updateImageProperty('${imageData.id}', 'y', this.value)">
          </div>
          <div class="property-row">
            <label>宽度:</label>
            <input type="number" id="inlineImageWidth" value="${imageData.width}" onchange="updateImageProperty('${imageData.id}', 'width', this.value)">
            <label>高度:</label>
            <input type="number" id="inlineImageHeight" value="${imageData.height}" onchange="updateImageProperty('${imageData.id}', 'height', this.value)">
          </div>
          <div class="property-row">
            <label>保持宽高比:</label>
            <input type="checkbox" id="inlineImageMaintainAspectRatio" ${imageData.maintainAspectRatio ? 'checked' : ''} onchange="updateImageProperty('${imageData.id}', 'maintainAspectRatio', this.checked)">
            <span>等比例缩放</span>
          </div>
          <div class="property-row">
            <label>缩放:</label>
            <input type="range" id="inlineImageScale" min="0.1" max="3" step="0.1" value="${imageData.scaleX}" onchange="updateImageProperty('${imageData.id}', 'scaleX', this.value)">
            <span id="inlineScaleValue">${imageData.scaleX}</span>
          </div>
          <div class="property-row" id="scaleYRow" style="${imageData.maintainAspectRatio ? 'display: none;' : ''}">
            <label>Y轴缩放:</label>
            <input type="range" id="inlineImageScaleY" min="0.1" max="3" step="0.1" value="${imageData.scaleY}" onchange="updateImageProperty('${imageData.id}', 'scaleY', this.value)">
            <span id="inlineScaleYValue">${imageData.scaleY}</span>
          </div>
          <div class="property-row">
            <label>旋转:</label>
            <input type="range" id="inlineImageRotation" min="0" max="360" value="${imageData.rotation}" onchange="updateImageProperty('${imageData.id}', 'rotation', this.value)">
            <span id="inlineRotationValue">${imageData.rotation}°</span>
          </div>
        </div>
        
        <div class="property-section">
          <h5>显示效果</h5>
          <div class="property-row">
            <label>透明度:</label>
            <input type="range" id="inlineImageOpacity" min="0" max="1" step="0.1" value="${imageData.opacity}" onchange="updateImageProperty('${imageData.id}', 'opacity', this.value)">
            <span id="inlineOpacityValue">${Math.round(imageData.opacity * 100)}%</span>
          </div>
          <div class="property-row">
            <label>圆角:</label>
            <input type="range" id="inlineImageBorderRadius" min="0" max="50" value="${imageData.borderRadius}" onchange="updateImageProperty('${imageData.id}', 'borderRadius', this.value)">
            <span id="inlineBorderRadiusValue">${imageData.borderRadius}px</span>
          </div>
          <div class="property-row">
            <label>混合模式:</label>
            <select id="inlineImageBlendMode" onchange="updateImageProperty('${imageData.id}', 'blendMode', this.value)">
              <option value="normal" ${imageData.blendMode === 'normal' ? 'selected' : ''}>正常</option>
              <option value="multiply" ${imageData.blendMode === 'multiply' ? 'selected' : ''}>正片叠底</option>
              <option value="screen" ${imageData.blendMode === 'screen' ? 'selected' : ''}>滤色</option>
              <option value="overlay" ${imageData.blendMode === 'overlay' ? 'selected' : ''}>叠加</option>
              <option value="soft-light" ${imageData.blendMode === 'soft-light' ? 'selected' : ''}>柔光</option>
              <option value="hard-light" ${imageData.blendMode === 'hard-light' ? 'selected' : ''}>强光</option>
            </select>
          </div>
          <div class="property-row">
            <label>适应方式:</label>
            <select id="inlineImageObjectFit" onchange="updateImageProperty('${imageData.id}', 'objectFit', this.value)">
              <option value="cover" ${imageData.objectFit === 'cover' ? 'selected' : ''}>覆盖</option>
              <option value="contain" ${imageData.objectFit === 'contain' ? 'selected' : ''}>包含</option>
              <option value="fill" ${imageData.objectFit === 'fill' ? 'selected' : ''}>填充</option>
              <option value="scale-down" ${imageData.objectFit === 'scale-down' ? 'selected' : ''}>缩小</option>
            </select>
          </div>
        </div>
        
        <div class="property-section">
          <h5>阴影效果</h5>
          <div class="property-row">
            <label>启用阴影:</label>
            <input type="checkbox" id="inlineShadowEnabled" ${imageData.shadow.enabled ? 'checked' : ''} onchange="updateShadowProperty('${imageData.id}', 'enabled', this.checked)">
            <span>显示阴影</span>
          </div>
          <div class="property-row">
            <label>阴影X偏移:</label>
            <input type="range" id="inlineShadowX" min="-20" max="20" value="${imageData.shadow.x}" onchange="updateShadowProperty('${imageData.id}', 'x', this.value)">
            <span id="inlineShadowXValue">${imageData.shadow.x}px</span>
          </div>
          <div class="property-row">
            <label>阴影Y偏移:</label>
            <input type="range" id="inlineShadowY" min="-20" max="20" value="${imageData.shadow.y}" onchange="updateShadowProperty('${imageData.id}', 'y', this.value)">
            <span id="inlineShadowYValue">${imageData.shadow.y}px</span>
          </div>
          <div class="property-row">
            <label>阴影模糊:</label>
            <input type="range" id="inlineShadowBlur" min="0" max="20" value="${imageData.shadow.blur}" onchange="updateShadowProperty('${imageData.id}', 'blur', this.value)">
            <span id="inlineShadowBlurValue">${imageData.shadow.blur}px</span>
          </div>
          <div class="property-row">
            <label>阴影颜色:</label>
            <input type="color" id="inlineShadowColor" value="${imageData.shadow.color}" onchange="updateShadowProperty('${imageData.id}', 'color', this.value)">
          </div>
        </div>
        
        <div class="property-section">
          <h5>层级管理</h5>
          <div class="property-row">
            <label>Z轴层级:</label>
            <input type="number" id="inlineImageZIndex" value="${imageData.zIndex}" onchange="updateImageProperty('${imageData.id}', 'zIndex', this.value)">
          </div>
          <div class="property-actions">
            <button onclick="bringToFront('${imageData.id}')" class="property-btn">置顶</button>
            <button onclick="sendToBack('${imageData.id}')" class="property-btn">置底</button>
            <button onclick="setAsBackground('${imageData.id}')" class="property-btn background">设为背景</button>
            <button onclick="duplicateLayer('${imageData.id}')" class="property-btn">复制</button>
            <button onclick="deleteFloatingImage('${imageData.id}')" class="property-btn delete">删除图层</button>
          </div>
          <div class="property-actions">
            <button onclick="testZIndex('${imageData.id}')" class="property-btn test">测试层级</button>
            <button onclick="testLayerManager()" class="property-btn test">测试管理器</button>
            <button onclick="showLayerInfo()" class="property-btn test">显示层级</button>
            <button onclick="debugCurrentState()" class="property-btn test">调试状态</button>
            <button onclick="debugBackgroundImage()" class="property-btn test">调试背景</button>
            <button onclick="forceShowBackgroundImages()" class="property-btn test">强制显示背景</button>
            <button onclick="testNewLayerOrder()" class="property-btn test">测试新层级</button>
            <button onclick="testButtonClicks()" class="property-btn test">测试按钮</button>
            <button onclick="debugButtons()" class="property-btn test">调试按钮</button>
            <button onclick="debugImageControls('${imageData.id}')" class="property-btn test">调试控制面板</button>
            <button onclick="testButtonClick('${imageData.id}', 'edit')" class="property-btn test">测试编辑按钮</button>
            <button onclick="testButtonClick('${imageData.id}', 'delete')" class="property-btn test">测试删除按钮</button>
            <button onclick="testButtonClick('${imageData.id}', 'bring-front')" class="property-btn test">测试置顶按钮</button>
            <button onclick="testButtonClick('${imageData.id}', 'send-back')" class="property-btn test">测试置底按钮</button>
            <button onclick="testButtonClick('${imageData.id}', 'background')" class="property-btn test">测试背景按钮</button>
            <button onclick="testLayerFunctions('${imageData.id}')" class="property-btn test">测试层级功能</button>
            <button onclick="forceFixImageLayers()" class="property-btn test">强制修复层级</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

// 绑定内联属性面板事件
function bindInlinePropertiesEvents(imageId) {
  // 这里可以添加一些特殊的事件绑定逻辑
  // 目前大部分事件都通过HTML的onchange属性直接绑定
}

// 为现有图片数据添加不等比例缩放属性
function addScalePropertiesToExistingImages() {
  // 处理floatingImages
  floatingImages.forEach(imageData => {
    if (typeof imageData.scaleX === 'undefined') {
      imageData.scaleX = imageData.scale || 1;
      imageData.scaleY = imageData.scale || 1;
      imageData.maintainAspectRatio = true;
      imageData.originalWidth = imageData.originalWidth || 0;
      imageData.originalHeight = imageData.originalHeight || 0;
    }
  });
  
  // 处理globalImages
  globalImages.forEach(imageData => {
    if (typeof imageData.scaleX === 'undefined') {
      imageData.scaleX = imageData.scale || 1;
      imageData.scaleY = imageData.scale || 1;
      imageData.maintainAspectRatio = true;
      imageData.originalWidth = imageData.originalWidth || 0;
      imageData.originalHeight = imageData.originalHeight || 0;
    }
  });
}

// 更新内联显示值
function updateInlineDisplayValues(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const scaleValue = document.getElementById('inlineScaleValue');
  const rotationValue = document.getElementById('inlineRotationValue');
  const opacityValue = document.getElementById('inlineOpacityValue');
  const borderRadiusValue = document.getElementById('inlineBorderRadiusValue');
  const shadowXValue = document.getElementById('inlineShadowXValue');
  const shadowYValue = document.getElementById('inlineShadowYValue');
  const shadowBlurValue = document.getElementById('inlineShadowBlurValue');
  
  if (scaleValue) scaleValue.textContent = imageData.scaleX;
  
  // 更新Y轴缩放值显示
  const scaleYValue = document.getElementById('inlineScaleYValue');
  if (scaleYValue) scaleYValue.textContent = imageData.scaleY;
  if (rotationValue) rotationValue.textContent = imageData.rotation + '°';
  if (opacityValue) opacityValue.textContent = Math.round(imageData.opacity * 100) + '%';
  if (borderRadiusValue) borderRadiusValue.textContent = imageData.borderRadius + 'px';
  if (shadowXValue) shadowXValue.textContent = imageData.shadow.x + 'px';
  if (shadowYValue) shadowYValue.textContent = imageData.shadow.y + 'px';
  if (shadowBlurValue) shadowBlurValue.textContent = imageData.shadow.blur + 'px';
}

// 关闭内联图片属性面板
function closeInlineImageProperties() {
  const propertiesPanel = document.getElementById('inlineImageProperties');
  if (propertiesPanel) {
    propertiesPanel.remove();
  }
  
  // 清除图片选择状态
  document.querySelectorAll('.floating-image').forEach(img => {
    img.style.borderColor = 'transparent';
    // 移除显示类
    img.querySelector('.floating-image-controls').classList.remove('show');
    img.querySelector('.image-resize-handles').style.display = 'none';
  });
}

// 清除图片编辑状态
function clearImageEdit() {
  // 关闭内联属性面板
  closeInlineImageProperties();
  
  // 清除图片选择状态
  document.querySelectorAll('.floating-image').forEach(img => {
    img.style.borderColor = 'transparent';
    img.classList.remove('selected');
    // 隐藏调整大小手柄
    const resizeHandles = img.querySelector('.image-resize-handles');
    if (resizeHandles) {
      resizeHandles.style.display = 'none';
    }
  });
}

// 更新图片属性
function updateImageProperty(imageId, property, value) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const oldValue = imageData[property];
  imageData[property] = parseFloat(value) || value;
  
  // 处理不等比例缩放
  if (property === 'scaleX' || property === 'scaleY') {
    if (imageData.maintainAspectRatio) {
      // 如果保持宽高比，同步更新另一个轴
      if (property === 'scaleX') {
        imageData.scaleY = imageData.scaleX;
      } else {
        imageData.scaleX = imageData.scaleY;
      }
    }
  } else if (property === 'maintainAspectRatio') {
    // 当切换宽高比模式时，同步当前缩放值
    if (value) {
      imageData.scaleY = imageData.scaleX;
    }
    // 更新UI显示
    const scaleYRow = document.getElementById('scaleYRow');
    if (scaleYRow) {
      scaleYRow.style.display = value ? 'none' : 'block';
    }
  }
  
  if (property === 'zIndex') {
    console.log(`更新zIndex: ${imageId} ${oldValue} -> ${imageData[property]}`);
  }
  
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    if (property === 'objectFit' || property === 'borderRadius') {
      const img = imageElement.querySelector('img');
      if (property === 'objectFit') {
        img.style.objectFit = value;
      } else {
        img.style.borderRadius = value + 'px';
      }
    } else if (property === 'visible') {
      imageElement.style.display = value ? 'block' : 'none';
    } else if (property === 'locked') {
      imageElement.style.pointerEvents = value ? 'none' : 'auto';
    } else if (property === 'name') {
      // 更新图层面板中的名称
      updateLayerList();
      // 更新内联面板标题
      const panelHeader = document.querySelector('.inline-image-properties .properties-header h4');
      if (panelHeader) {
        panelHeader.textContent = `图层属性 - ${value}`;
      }
    } else {
      applyImageStyles(imageElement, imageData);
    }
  }
  
  // 更新编辑器显示值
  updateEditorDisplayValues(imageId);
  // 更新内联面板显示值
  updateInlineDisplayValues(imageId);
}

// 更新阴影属性
function updateShadowProperty(imageId, property, value) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  imageData.shadow[property] = parseFloat(value) || value;
  
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    applyImageStyles(imageElement, imageData);
  }
  
  // 更新编辑器显示值
  updateEditorDisplayValues(imageId);
  // 更新内联面板显示值
  updateInlineDisplayValues(imageId);
}

// 更新编辑器显示值
function updateEditorDisplayValues(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const scaleValue = document.getElementById('scaleValue');
  const rotationValue = document.getElementById('rotationValue');
  const opacityValue = document.getElementById('opacityValue');
  const borderRadiusValue = document.getElementById('borderRadiusValue');
  const shadowXValue = document.getElementById('shadowXValue');
  const shadowYValue = document.getElementById('shadowYValue');
  const shadowBlurValue = document.getElementById('shadowBlurValue');
  
  if (scaleValue) scaleValue.textContent = imageData.scale;
  if (rotationValue) rotationValue.textContent = imageData.rotation + '°';
  if (opacityValue) opacityValue.textContent = Math.round(imageData.opacity * 100) + '%';
  if (borderRadiusValue) borderRadiusValue.textContent = imageData.borderRadius + 'px';
  if (shadowXValue) shadowXValue.textContent = imageData.shadow.x + 'px';
  if (shadowYValue) shadowYValue.textContent = imageData.shadow.y + 'px';
  if (shadowBlurValue) shadowBlurValue.textContent = imageData.shadow.blur + 'px';
}

// 显示图层面板
function showLayerPanel() {
  const integratedPanel = document.getElementById('integratedLayerPanel');
  if (integratedPanel) {
    integratedPanel.classList.add('show');
    updateIntegratedLayerList();
  }
}

// 隐藏图层面板
function hideLayerPanel() {
  const integratedPanel = document.getElementById('integratedLayerPanel');
  if (integratedPanel) {
    integratedPanel.classList.remove('show');
  }
}

// 切换标签页
function switchTab(tabName) {
  // 更新标签按钮状态
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  
  // 更新标签页内容
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  document.getElementById(tabName + 'Tab').classList.add('active');
  
  // 如果切换到属性标签页，更新属性内容
  if (tabName === 'properties') {
    updatePropertiesContent();
  }
}

// 更新集成式图层列表
function updateIntegratedLayerList() {
  const layerListContent = document.getElementById('layerListContent');
  if (!layerListContent) return;
  
  let layerHTML = '';
  
  // 按zIndex排序，最上层在前
  const sortedImages = [...floatingImages].sort((a, b) => b.zIndex - a.zIndex);
  
  sortedImages.forEach((image, index) => {
    const isSelected = document.querySelector(`#${image.id}`)?.classList.contains('selected');
    layerHTML += `
      <div class="layer-item ${isSelected ? 'selected' : ''}" data-image-id="${image.id}">
        <div class="layer-item-header">
          <div class="layer-visibility">
            <button onclick="toggleLayerVisibility('${image.id}')" class="visibility-btn ${image.visible ? 'visible' : 'hidden'}">
              ${image.visible ? '👁' : '👁‍🗨'}
            </button>
          </div>
          <div class="layer-lock">
            <button onclick="toggleLayerLock('${image.id}')" class="lock-btn ${image.locked ? 'locked' : 'unlocked'}">
              ${image.locked ? '🔒' : '🔓'}
            </button>
          </div>
          <div class="layer-name" onclick="selectLayer('${image.id}')">
            ${image.name}
          </div>
          <div class="layer-actions">
            <button onclick="duplicateLayer('${image.id}')" class="action-btn" title="复制">📋</button>
            <button onclick="deleteLayer('${image.id}')" class="action-btn delete" title="删除">🗑</button>
          </div>
        </div>
        <div class="layer-item-preview">
          <img src="${image.src}" alt="${image.name}" style="width: 100%; height: 40px; object-fit: cover; border-radius: 4px;">
        </div>
      </div>
    `;
  });
  
  layerListContent.innerHTML = layerHTML;
}

// 更新属性编辑内容
function updatePropertiesContent() {
  const propertiesContent = document.getElementById('propertiesContent');
  const selectedLayerName = document.getElementById('selectedLayerName');
  
  if (!propertiesContent) return;
  
  // 查找当前选中的图层
  const selectedImage = floatingImages.find(img => 
    document.querySelector(`#${img.id}`)?.classList.contains('selected')
  );
  
  if (selectedImage) {
    selectedLayerName.textContent = selectedImage.name;
    
    const propertiesHTML = `
      <div class="property-group">
        <h5>基本信息</h5>
        <div class="property-row">
          <label>名称:</label>
          <input type="text" value="${selectedImage.name}" onchange="updateImageProperty('${selectedImage.id}', 'name', this.value)">
        </div>
        <div class="property-row">
          <label>可见:</label>
          <input type="checkbox" ${selectedImage.visible ? 'checked' : ''} onchange="updateImageProperty('${selectedImage.id}', 'visible', this.checked)">
        </div>
        <div class="property-row">
          <label>锁定:</label>
          <input type="checkbox" ${selectedImage.locked ? 'checked' : ''} onchange="updateImageProperty('${selectedImage.id}', 'locked', this.checked)">
        </div>
      </div>
      
      <div class="property-group">
        <h5>位置和大小</h5>
        <div class="property-row">
          <label>X:</label>
          <input type="number" value="${selectedImage.x}" onchange="updateImageProperty('${selectedImage.id}', 'x', this.value)">
          <label>Y:</label>
          <input type="number" value="${selectedImage.y}" onchange="updateImageProperty('${selectedImage.id}', 'y', this.value)">
        </div>
        <div class="property-row">
          <label>宽:</label>
          <input type="number" value="${selectedImage.width}" onchange="updateImageProperty('${selectedImage.id}', 'width', this.value)">
          <label>高:</label>
          <input type="number" value="${selectedImage.height}" onchange="updateImageProperty('${selectedImage.id}', 'height', this.value)">
        </div>
        <div class="property-row">
          <label>缩放:</label>
          <input type="range" min="0.1" max="3" step="0.1" value="${selectedImage.scale}" onchange="updateImageProperty('${selectedImage.id}', 'scale', this.value)">
          <span>${selectedImage.scale}</span>
        </div>
        <div class="property-row">
          <label>旋转:</label>
          <input type="range" min="0" max="360" value="${selectedImage.rotation}" onchange="updateImageProperty('${selectedImage.id}', 'rotation', this.value)">
          <span>${selectedImage.rotation}°</span>
        </div>
      </div>
      
      <div class="property-group">
        <h5>显示效果</h5>
        <div class="property-row">
          <label>透明度:</label>
          <input type="range" min="0" max="1" step="0.1" value="${selectedImage.opacity}" onchange="updateImageProperty('${selectedImage.id}', 'opacity', this.value)">
          <span>${Math.round(selectedImage.opacity * 100)}%</span>
        </div>
        <div class="property-row">
          <label>圆角:</label>
          <input type="range" min="0" max="50" value="${selectedImage.borderRadius}" onchange="updateImageProperty('${selectedImage.id}', 'borderRadius', this.value)">
          <span>${selectedImage.borderRadius}px</span>
        </div>
        <div class="property-row">
          <label>混合:</label>
          <select onchange="updateImageProperty('${selectedImage.id}', 'blendMode', this.value)">
            <option value="normal" ${selectedImage.blendMode === 'normal' ? 'selected' : ''}>正常</option>
            <option value="multiply" ${selectedImage.blendMode === 'multiply' ? 'selected' : ''}>正片叠底</option>
            <option value="screen" ${selectedImage.blendMode === 'screen' ? 'selected' : ''}>滤色</option>
            <option value="overlay" ${selectedImage.blendMode === 'overlay' ? 'selected' : ''}>叠加</option>
            <option value="soft-light" ${selectedImage.blendMode === 'soft-light' ? 'selected' : ''}>柔光</option>
            <option value="hard-light" ${selectedImage.blendMode === 'hard-light' ? 'selected' : ''}>强光</option>
          </select>
        </div>
        <div class="property-row">
          <label>适应:</label>
          <select onchange="updateImageProperty('${selectedImage.id}', 'objectFit', this.value)">
            <option value="cover" ${selectedImage.objectFit === 'cover' ? 'selected' : ''}>覆盖</option>
            <option value="contain" ${selectedImage.objectFit === 'contain' ? 'selected' : ''}>包含</option>
            <option value="fill" ${selectedImage.objectFit === 'fill' ? 'selected' : ''}>填充</option>
            <option value="scale-down" ${selectedImage.objectFit === 'scale-down' ? 'selected' : ''}>缩小</option>
          </select>
        </div>
      </div>
      
      <div class="property-group">
        <h5>阴影效果</h5>
        <div class="property-row">
          <label>启用:</label>
          <input type="checkbox" ${selectedImage.shadow.enabled ? 'checked' : ''} onchange="updateShadowProperty('${selectedImage.id}', 'enabled', this.checked)">
        </div>
        <div class="property-row">
          <label>X偏移:</label>
          <input type="range" min="-20" max="20" value="${selectedImage.shadow.x}" onchange="updateShadowProperty('${selectedImage.id}', 'x', this.value)">
          <span>${selectedImage.shadow.x}px</span>
        </div>
        <div class="property-row">
          <label>Y偏移:</label>
          <input type="range" min="-20" max="20" value="${selectedImage.shadow.y}" onchange="updateShadowProperty('${selectedImage.id}', 'y', this.value)">
          <span>${selectedImage.shadow.y}px</span>
        </div>
        <div class="property-row">
          <label>模糊:</label>
          <input type="range" min="0" max="20" value="${selectedImage.shadow.blur}" onchange="updateShadowProperty('${selectedImage.id}', 'blur', this.value)">
          <span>${selectedImage.shadow.blur}px</span>
        </div>
        <div class="property-row">
          <label>颜色:</label>
          <input type="color" value="${selectedImage.shadow.color}" onchange="updateShadowProperty('${selectedImage.id}', 'color', this.value)">
        </div>
      </div>
      
      <div class="property-group">
        <h5>层级管理</h5>
        <div class="property-row">
          <label>Z轴:</label>
          <input type="number" value="${selectedImage.zIndex}" onchange="updateImageProperty('${selectedImage.id}', 'zIndex', this.value)">
        </div>
        <div class="property-actions">
          <button onclick="bringToFront('${selectedImage.id}')" class="property-btn">置顶</button>
          <button onclick="sendToBack('${selectedImage.id}')" class="property-btn">置底</button>
          <button onclick="duplicateLayer('${selectedImage.id}')" class="property-btn">复制</button>
        </div>
      </div>
    `;
    
    propertiesContent.innerHTML = propertiesHTML;
  } else {
    selectedLayerName.textContent = '未选择图层';
    propertiesContent.innerHTML = '<p style="text-align: center; color: #999; font-style: italic; margin-top: 50px;">请选择一个图层来编辑属性</p>';
  }
}

// 隐藏图层面板（同时兼容旧版 #layerPanel 和当前的整合面板）
function hideLayerPanel() {
  const integratedPanel = document.getElementById('integratedLayerPanel');
  if (integratedPanel) integratedPanel.classList.remove('show');
  const layerPanel = document.getElementById('layerPanel');
  if (layerPanel) layerPanel.style.display = 'none';
  const btn = document.getElementById('layerPanelToggleBtn');
  if (btn) btn.classList.remove('active');
}

// 更新图层列表
function updateLayerList() {
  const layerList = document.getElementById('layerList');
  if (!layerList) return;
  
  let layerHTML = '';
  
  // 按zIndex排序，最上层在前
  const sortedImages = [...floatingImages].sort((a, b) => b.zIndex - a.zIndex);
  
  sortedImages.forEach((image, index) => {
    const isSelected = document.querySelector(`#${image.id}`)?.classList.contains('selected');
    layerHTML += `
      <div class="layer-item ${isSelected ? 'selected' : ''}" data-image-id="${image.id}">
        <div class="layer-item-header">
          <div class="layer-visibility">
            <button onclick="toggleLayerVisibility('${image.id}')" class="visibility-btn ${image.visible ? 'visible' : 'hidden'}">
              ${image.visible ? '👁' : '👁‍🗨'}
            </button>
          </div>
          <div class="layer-lock">
            <button onclick="toggleLayerLock('${image.id}')" class="lock-btn ${image.locked ? 'locked' : 'unlocked'}">
              ${image.locked ? '🔒' : '🔓'}
            </button>
          </div>
          <div class="layer-name" onclick="selectLayer('${image.id}')">
            ${image.name}
          </div>
          <div class="layer-actions">
            <button onclick="duplicateLayer('${image.id}')" class="action-btn" title="复制">📋</button>
            <button onclick="deleteLayer('${image.id}')" class="action-btn delete" title="删除">🗑</button>
          </div>
        </div>
        <div class="layer-item-preview">
          <img src="${image.src}" alt="${image.name}" style="width: 100%; height: 40px; object-fit: cover; border-radius: 4px;">
        </div>
      </div>
    `;
  });
  
  layerList.innerHTML = layerHTML;
}

// 选择图层
function selectLayer(imageId) {
  // 清除其他选择
  document.querySelectorAll('.floating-image').forEach(img => {
    img.classList.remove('selected');
    img.style.borderColor = 'transparent';
  });
  
  // 选择当前图层
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    imageElement.classList.add('selected');
    imageElement.style.borderColor = '#667eea';
  }
  
  // 更新图层列表选择状态
  document.querySelectorAll('.layer-item').forEach(item => {
    item.classList.remove('selected');
  });
  
  const layerItem = document.querySelector(`[data-image-id="${imageId}"]`);
  if (layerItem) {
    layerItem.classList.add('selected');
  }
}

// 切换图层可见性
function toggleLayerVisibility(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (imageData) {
    imageData.visible = !imageData.visible;
    
    const imageElement = document.getElementById(imageId);
    if (imageElement) {
      imageElement.style.display = imageData.visible ? 'block' : 'none';
    }
    
    updateLayerList();
  }
}

// 切换图层锁定状态
function toggleLayerLock(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (imageData) {
    imageData.locked = !imageData.locked;
    
    const imageElement = document.getElementById(imageId);
    if (imageElement) {
      imageElement.style.pointerEvents = imageData.locked ? 'none' : 'auto';
    }
    
    updateLayerList();
  }
}

// 复制图层
function duplicateLayer(imageId) {
  const originalImage = floatingImages.find(img => img.id === imageId);
  if (!originalImage) return;
  
  const newImageId = 'floating-image-' + (++imageCounter);
  const duplicatedImage = {
    ...originalImage,
    id: newImageId,
    name: originalImage.name + ' 副本',
    x: originalImage.x + 20,
    y: originalImage.y + 20,
    zIndex: originalImage.zIndex + 1
  };
  
  floatingImages.push(duplicatedImage);
  createFloatingImageElement(duplicatedImage);
  updateLayerList();
}

// 删除图层
function deleteLayer(imageId) {
  if (confirm('确定要删除这个图层吗？')) {
    const imageElement = document.getElementById(imageId);
    if (imageElement) {
      imageElement.remove();
    }
    
    floatingImages = floatingImages.filter(img => img.id !== imageId);
    updateLayerList();
  }
}

// 关闭图片编辑器
function closeImageEditor() {
  const overlay = document.getElementById('imageEditorOverlay');
  if (overlay) {
    overlay.remove();
  }
}

// 置顶图层
function bringToFront(layerId) {
  console.log(`置顶图层: ${layerId}`);
  globalLayerManager.bringToFront(layerId);
  
  // 同时更新图片数据中的zIndex
  const imageData = floatingImages.find(img => img.id === layerId);
  if (imageData) {
    const layer = globalLayerManager.layers.find(l => l.id === layerId);
    if (layer) {
      imageData.zIndex = layer.zIndex;
      const imageElement = document.getElementById(layerId);
      if (imageElement) {
        // 移除背景图片类
        imageElement.classList.remove('background-image');
        applyImageStyles(imageElement, imageData);
      }
    }
  }
}

// 置底图层
function sendToBack(layerId) {
  console.log(`置底图层: ${layerId}`);
  globalLayerManager.sendToBack(layerId);
  
  // 同时更新图片数据中的zIndex
  const imageData = floatingImages.find(img => img.id === layerId);
  if (imageData) {
    const layer = globalLayerManager.layers.find(l => l.id === layerId);
    if (layer) {
      imageData.zIndex = layer.zIndex;
      const imageElement = document.getElementById(layerId);
      if (imageElement) {
        // 移除背景图片类
        imageElement.classList.remove('background-image');
        applyImageStyles(imageElement, imageData);
        console.log(`图片 ${layerId} 已置底，zIndex: ${imageData.zIndex}`);
      }
    }
  }
}

// 设置为背景
function setAsBackground(layerId) {
  console.log(`设置为背景: ${layerId}`);
  globalLayerManager.setAsBackground(layerId);
  
  // 同时更新图片数据中的zIndex
  const imageData = floatingImages.find(img => img.id === layerId);
  if (imageData) {
    const layer = globalLayerManager.layers.find(l => l.id === layerId);
    if (layer) {
      imageData.zIndex = layer.zIndex;
      const imageElement = document.getElementById(layerId);
      if (imageElement) {
        // 添加背景图片类
        imageElement.classList.add('background-image');
        applyImageStyles(imageElement, imageData);
        console.log(`图片 ${layerId} 已设为背景，zIndex: ${imageData.zIndex}`);
      }
    }
  }
}

// 使图片可调整大小
function makeImageResizable(imageElement, imageData) {
  const handles = imageElement.querySelectorAll('.resize-handle');
  
  handles.forEach(handle => {
    handle.addEventListener('mousedown', function(e) {
      e.stopPropagation();
      
      const handleType = this.getAttribute('data-handle');
      let isResizing = false;
      let startX, startY, startWidth, startHeight, startLeft, startTop;
      
      const startResize = (e) => {
        isResizing = true;
        startX = e.clientX;
        startY = e.clientY;
        startWidth = imageData.width;
        startHeight = imageData.height;
        startLeft = imageData.x;
        startTop = imageData.y;
        
        imageElement.style.borderColor = '#667eea';
        imageElement.style.zIndex = '9999';
      };
      
      const doResize = (e) => {
        if (!isResizing) return;
        
        const deltaX = (e.clientX - startX) / __cz();
        const deltaY = (e.clientY - startY) / __cz();
        
        let newWidth = startWidth;
        let newHeight = startHeight;
        let newLeft = startLeft;
        let newTop = startTop;
        
        switch (handleType) {
          case 'se':
            newWidth = startWidth + deltaX;
            newHeight = startHeight + deltaY;
            break;
          case 'sw':
            newWidth = startWidth - deltaX;
            newHeight = startHeight + deltaY;
            newLeft = startLeft + deltaX;
            break;
          case 'ne':
            newWidth = startWidth + deltaX;
            newHeight = startHeight - deltaY;
            newTop = startTop + deltaY;
            break;
          case 'nw':
            newWidth = startWidth - deltaX;
            newHeight = startHeight - deltaY;
            newLeft = startLeft + deltaX;
            newTop = startTop + deltaY;
            break;
        }
        
        // 限制最小尺寸
        newWidth = Math.max(50, newWidth);
        newHeight = Math.max(50, newHeight);
        
        imageData.width = newWidth;
        imageData.height = newHeight;
        imageData.x = newLeft;
        imageData.y = newTop;
        
        applyImageStyles(imageElement, imageData);
      };
      
      const stopResize = () => {
        if (isResizing) {
          isResizing = false;
          imageElement.style.borderColor = 'transparent';
          imageElement.style.zIndex = imageData.zIndex;
        }
        
        document.removeEventListener('mousemove', doResize);
        document.removeEventListener('mouseup', stopResize);
      };
      
      startResize(e);
      document.addEventListener('mousemove', doResize);
      document.addEventListener('mouseup', stopResize);
    });
  });
}

// 调整浮动图片大小
function resizeFloatingImage(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const newWidth = prompt('请输入新的宽度 (像素):', imageData.width);
  const newHeight = prompt('请输入新的高度 (像素):', imageData.height);
  
  if (newWidth && newHeight) {
    imageData.width = parseInt(newWidth);
    imageData.height = parseInt(newHeight);
    
    const imageElement = document.getElementById(imageId);
    if (imageElement) {
      imageElement.style.width = imageData.width + 'px';
      imageElement.style.height = imageData.height + 'px';
    }
  }
}

// 应用区域样式
function applySectionStyles(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 应用背景样式 - 背景图片在最底层
  if (section.backgroundImage) {
    sectionElement.style.backgroundImage = `url(${section.backgroundImage})`;
    
    // 使用背景设置或默认值
    const settings = section.backgroundSettings || {
      size: '100% auto', // 默认宽度100%，高度自动
      position: 'top center', // 默认顶部对齐
      repeat: 'no-repeat',
      attachment: 'scroll'
    };
    
            // 应用背景样式 - 始终顶部对齐，宽度100%，防止倾斜
        sectionElement.style.backgroundSize = '100% auto'; // 强制宽度100%，高度自动
        sectionElement.style.backgroundPosition = 'top center'; // 强制顶部对齐
        sectionElement.style.backgroundRepeat = 'no-repeat';
        sectionElement.style.backgroundAttachment = 'scroll';
        sectionElement.style.zIndex = 0; // 背景图片在最底层
        sectionElement.style.overflow = 'hidden'; // 隐藏超出部分，实现裁切效果
        
        // 确保背景图片不会导致区域变形
        sectionElement.style.transform = 'none';
        sectionElement.style.skew = 'none';
        sectionElement.style.rotate = 'none';
    
    console.log('背景图片已应用，顶部对齐，宽度100%');
  } else if (section.backgroundColor && section.backgroundColor !== 'transparent') {
    sectionElement.style.backgroundImage = 'none';
    sectionElement.style.backgroundColor = section.backgroundColor;
  } else {
    sectionElement.style.backgroundImage = 'none';
    sectionElement.style.backgroundColor = 'transparent';
  }
  
  // 如果是合并区域，确保背景样式正确应用
  if (section.type === 'merged') {
    console.log('合并区域背景样式已应用:', sectionId, '背景图片:', section.backgroundImage ? '有' : '无');
    console.log('合并区域背景图片数据:', section.backgroundImage ? section.backgroundImage.substring(0, 50) + '...' : '无');
    
    // 确保合并区域的背景图片层级正确
    if (section.backgroundImage) {
      sectionElement.style.zIndex = '0';
      // 强制应用背景图片样式
      const settings = section.backgroundSettings || {
        size: 'cover',
        position: 'center',
        repeat: 'no-repeat',
        attachment: 'scroll'
      };
      sectionElement.style.backgroundImage = `url(${section.backgroundImage})`;
      
      // 处理自定义尺寸
      if (settings.size === 'custom' && settings.customWidth && settings.customHeight) {
        const customSize = `${settings.customWidth}% ${settings.customHeight}%`;
        sectionElement.style.backgroundSize = customSize;
      } else {
        sectionElement.style.backgroundSize = settings.size;
      }
      
      // 如果有自定义位置，使用自定义位置；否则使用预设位置
      if (settings.customX !== undefined && settings.customY !== undefined) {
        let positionX, positionY;
        if (settings.customX <= 0) positionX = 'left';
        else if (settings.customX >= 100) positionX = 'right';
        else positionX = settings.customX + '%';
        
        if (settings.customY <= 0) positionY = 'top';
        else if (settings.customY >= 100) positionY = 'bottom';
        else positionY = settings.customY + '%';
        
        sectionElement.style.backgroundPosition = `${positionX} ${positionY}`;
        console.log('合并区域使用自定义位置:', `${positionX} ${positionY}`);
      } else {
        sectionElement.style.backgroundPosition = 'top center'; // 强制使用顶对齐
        console.log('合并区域使用顶对齐位置');
      }
      
      sectionElement.style.backgroundRepeat = settings.repeat;
      sectionElement.style.backgroundAttachment = settings.attachment;
      console.log('合并区域背景图片样式已强制应用');
    }
  }
  
  // 应用主标题样式（Hero区域）
  const titleElement = sectionElement.querySelector('.hero-title');
  if (titleElement) {
    if (section.titleFontFamily && section.titleFontFamily !== 'inherit') {
      titleElement.style.fontFamily = section.titleFontFamily;
    }
    if (section.titleFontSize && section.titleFontSize !== 'inherit') {
      titleElement.style.fontSize = section.titleFontSize;
    }
    if (section.titleColor) {
      titleElement.style.color = section.titleColor;
    }
    // 应用主标题位置
    if (section.titleTopOffset !== undefined) {
      titleElement.style.position = 'relative';
      titleElement.style.top = section.titleTopOffset + 'px';
      console.log('应用主标题位置:', section.titleTopOffset + 'px');
    }
    if (section.titleAlign) {
      titleElement.style.textAlign = section.titleAlign;
    }
  }
  
  // 应用副标题样式（Hero区域）
  const subtitleElement = sectionElement.querySelector('.hero-subtitle');
  if (subtitleElement) {
    if (section.subtitleFontFamily && section.subtitleFontFamily !== 'inherit') {
      subtitleElement.style.fontFamily = section.subtitleFontFamily;
    }
    if (section.subtitleFontSize && section.subtitleFontSize !== 'inherit') {
      subtitleElement.style.fontSize = section.subtitleFontSize;
    }
    if (section.subtitleColor) {
      subtitleElement.style.color = section.subtitleColor;
    }
    // 应用副标题位置
    if (section.subtitleTopOffset !== undefined) {
      subtitleElement.style.position = 'relative';
      subtitleElement.style.top = section.subtitleTopOffset + 'px';
      console.log('应用副标题位置:', section.subtitleTopOffset + 'px');
    }
    if (section.subtitleAlign) {
      subtitleElement.style.textAlign = section.subtitleAlign;
    }
  }
  
  // 应用普通区域标题样式
  const titleElements = sectionElement.querySelectorAll('.content-title, .section-title-bar');
  titleElements.forEach(element => {
    if (section.sectionTitleFontFamily && section.sectionTitleFontFamily !== 'inherit') {
      element.style.fontFamily = section.sectionTitleFontFamily;
    }
    if (section.sectionTitleFontSize && section.sectionTitleFontSize !== 'inherit') {
      element.style.fontSize = section.sectionTitleFontSize;
    }
    if (section.sectionTitleColor) {
      element.style.color = section.sectionTitleColor;
    }
    // 应用标题位置
    if (section.sectionTitleTopOffset !== undefined) {
      element.style.position = 'relative';
      element.style.top = section.sectionTitleTopOffset + 'px';
      console.log('应用区域标题位置:', section.sectionTitleTopOffset + 'px');
    }
    if (section.sectionTitleAlign) {
      element.style.textAlign = section.sectionTitleAlign;
    }
  });
  

  
  // 为标题栏添加背景编辑功能（在编辑模式下）
  if (document.body.classList.contains('edit-mode')) {
    makeTitleBarEditable(sectionElement, section);
  }
  
  // 应用普通区域内容样式
  const contentElements = sectionElement.querySelectorAll('.text');
  contentElements.forEach(element => {
    if (section.sectionContentFontFamily && section.sectionContentFontFamily !== 'inherit') {
      element.style.fontFamily = section.sectionContentFontFamily;
    }
    if (section.sectionContentFontSize && section.sectionContentFontSize !== 'inherit') {
      element.style.fontSize = section.sectionContentFontSize;
    }
    if (section.sectionContentColor) {
      element.style.color = section.sectionContentColor;
    }
    // 应用内容位置
    if (section.sectionContentTopOffset !== undefined) {
      element.style.position = 'relative';
      element.style.top = section.sectionContentTopOffset + 'px';
      console.log('应用区域内容位置:', section.sectionContentTopOffset + 'px');
    }
    if (section.sectionContentAlign) {
      element.style.textAlign = section.sectionContentAlign;
    }
  });
  
  // 应用其他区域的文字样式（保持兼容性）
  const otherTextElements = sectionElement.querySelectorAll('.content-title, .text');
  otherTextElements.forEach(element => {
    if (section.fontFamily && section.fontFamily !== 'inherit') {
      element.style.fontFamily = section.fontFamily;
    }
    if (section.fontSize && section.fontSize !== 'inherit') {
      element.style.fontSize = section.fontSize;
    }
    if (section.textAlign) {
      element.style.textAlign = section.textAlign;
    }
    if (section.textColor) {
      element.style.color = section.textColor;
    }
    if (section.fontWeight) {
      element.style.fontWeight = section.fontWeight;
    }
    if (section.fontStyle) {
      element.style.fontStyle = section.fontStyle;
    }
  });
  
  // 单独处理section-title-bar，避免覆盖新的标题栏样式
  const titleBarElements = sectionElement.querySelectorAll('.section-title-bar');
  titleBarElements.forEach(element => {
    // 如果已经有新的标题栏样式，则不应用旧的样式
    if (section.titleBarStyle) {
      return;
    }
    
    if (section.fontFamily && section.fontFamily !== 'inherit') {
      element.style.fontFamily = section.fontFamily;
    }
    if (section.fontSize && section.fontSize !== 'inherit') {
      element.style.fontSize = section.fontSize;
    }
    if (section.textAlign) {
      element.style.textAlign = section.textAlign;
    }
    if (section.textColor) {
      element.style.color = section.textColor;
    }
    if (section.fontWeight) {
      element.style.fontWeight = section.fontWeight;
    }
    if (section.fontStyle) {
      element.style.fontStyle = section.fontStyle;
    }
  });
  
  // 应用Logo样式
  if (section.logoSize) {
    applyLogoStyles(sectionId);
  }
  
  // 应用自定义文本
  applyCustomTexts(sectionElement, section);
  
  // 应用标题栏样式
  applyTitleBarStyles(sectionId);
  
  // 如果是合并区域，应用合并区域的特殊样式
  if (section.type === 'merged') {
    applyMergedSectionStyles(sectionId);
  }
}

// 应用自定义文本到元素
function applyCustomTexts(sectionElement, section) {
  // 应用按钮文本
  if (section.buttonTexts) {
    Object.keys(section.buttonTexts).forEach(className => {
      const button = sectionElement.querySelector(`.${className}`);
      if (button && !button.querySelector('img')) {
        button.innerHTML = section.buttonTexts[className];
      }
    });
  }
  
  // 应用自定义文本
  if (section.customTexts) {
    Object.keys(section.customTexts).forEach(elementId => {
      const element = sectionElement.querySelector(`#${elementId}`) || 
                     sectionElement.querySelector(`.${elementId}`);
      if (element) {
        element.innerHTML = section.customTexts[elementId];
      }
    });
  }
  
  // 应用特定类型的文本
  if (section.statValue) {
    const statValue = sectionElement.querySelector('.stat-value');
    if (statValue) {
      statValue.innerHTML = section.statValue;
    }
  }
  
  if (section.statLabel) {
    const statLabel = sectionElement.querySelector('.stat-label');
    if (statLabel) {
      statLabel.innerHTML = section.statLabel;
    }
  }
}

// 全局变量：当前选择模式
let currentSelectionMode = null; // 'duplicate' 或 'delete' 或 null

// 启用区域选择模式
function enableSectionSelection(mode) {
  if (contentSections.length === 0) {
    let message = '';
    if (mode === 'duplicate') message = '复制';
    else if (mode === 'delete') message = '删除';
    else if (mode === 'spacing') message = '间距控制';
    alert(`当前没有可${message}的区域`);
    return;
  }
  
  currentSelectionMode = mode;
  
  // 更新按钮状态
  updateSelectionButtons();
  
  // 添加选择提示
  showSelectionHint(mode);
  
  // 为所有区域添加选择样式
  addSelectionStyles();
  
  let modeText = '';
  if (mode === 'duplicate') modeText = '复制';
  else if (mode === 'delete') modeText = '删除';
  else if (mode === 'spacing') modeText = '间距控制';
  
  console.log(`已启用${modeText}选择模式`);
}

// 启用点击复制模式
function enableClickCopyMode() {
  if (contentSections.length === 0) {
    alert('当前没有可复制的区域');
    return;
  }
  
  isClickCopyMode = true;
  

  

  
  // 为所有区域添加点击复制样式
  addClickCopyStyles();
  
  console.log('已启用点击复制模式');
}



// 更新选择按钮状态
function updateSelectionButtons() {
  const spacingBtn = document.querySelector('button[onclick="enableSectionSelection(\'spacing\')"]');
  
  if (spacingBtn) {
    if (currentSelectionMode === 'spacing') {
      spacingBtn.textContent = '✅ 完成间距控制';
      spacingBtn.style.background = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
    } else {
      spacingBtn.textContent = '📏 选中区域间距控制';
      spacingBtn.style.background = '';
    }
  }
}



// 显示选择提示
function showSelectionHint(mode) {
  // 移除现有提示
  const existingHint = document.getElementById('selectionHint');
  if (existingHint) {
    existingHint.remove();
  }
  
  let icon = '📋';
  let text = '点击要复制的区域，或点击"完成"按钮取消';
  
  if (mode === 'delete') {
    icon = '🗑️';
    text = '点击要删除的区域，或点击"完成"按钮取消';
  } else if (mode === 'spacing') {
    icon = '📏';
    text = '点击要调整间距的区域，或点击"完成"按钮取消';
  }
  
  const hintHTML = `
    <div id="selectionHint" class="selection-hint">
      <div class="hint-content">
        <span class="hint-icon">${icon}</span>
        <span class="hint-text">${text}</span>
        <button class="hint-close" onclick="cancelSelection()">×</button>
      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', hintHTML);
}



// 添加选择样式
function addSelectionStyles() {
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    section.classList.add('selection-mode');
    section.style.cursor = 'pointer';
    
    // 暂时移除原有的编辑点击事件
    section.removeEventListener('click', handleSectionClick);
    
    // 添加选择点击事件
    section.addEventListener('click', handleSectionSelection);
  });
}

// 添加点击复制样式
function addClickCopyStyles() {
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    section.classList.add('click-copy-mode');
    section.style.cursor = 'copy';
    
    // 暂时移除原有的编辑点击事件
    section.removeEventListener('click', handleSectionClick);
    
    // 添加点击复制事件
    section.addEventListener('click', handleClickCopy);
  });
}

// 处理区域选择
function handleSectionSelection(e) {
  if (!currentSelectionMode) return;
  
  e.stopPropagation();
  const sectionId = e.currentTarget.getAttribute('data-id');
  
  if (currentSelectionMode === 'duplicate') {
    duplicateSection(sectionId);
  } else if (currentSelectionMode === 'delete') {
    deleteSection(sectionId);
  } else if (currentSelectionMode === 'spacing') {
    // 间距控制模式：显示间距控制面板
    showSectionSpacingControl(sectionId);
    // 操作完成后禁用选择模式
    cancelSelection();
    return;
  }
  
  // 操作完成后禁用选择模式
  cancelSelection();
}

// 处理点击复制
function handleClickCopy(e) {
  if (!isClickCopyMode) return;
  
  e.stopPropagation();
  const sectionId = e.currentTarget.getAttribute('data-id');
  
  // 直接复制区域
  duplicateSection(sectionId);
  
  // 点击复制模式保持激活状态，用户可以继续复制其他区域
  console.log('区域复制成功，点击复制模式保持激活');
}

// 取消选择模式
function cancelSelection() {
  currentSelectionMode = null;
  
  // 移除选择样式
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    section.classList.remove('selection-mode');
    section.style.cursor = '';
    section.removeEventListener('click', handleSectionSelection);
    
    // 恢复原有的点击事件（用于编辑）
    section.addEventListener('click', handleSectionClick);
  });
  
  // 移除提示
  const hint = document.getElementById('selectionHint');
  if (hint) {
    hint.remove();
  }
  
  // 恢复按钮状态
  updateSelectionButtons();
  
  // 重新设置拖拽和编辑事件，确保新渲染的内容也有正确的事件
  setupDragAndDrop();
  
  console.log('已取消选择模式，编辑功能已恢复');
}

// 取消点击复制模式
function cancelClickCopyMode() {
  isClickCopyMode = false;
  
  // 移除点击复制样式
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    section.classList.remove('click-copy-mode');
    section.style.cursor = '';
    section.removeEventListener('click', handleClickCopy);
    
    // 恢复原有的点击事件（用于编辑）
    section.addEventListener('click', handleSectionClick);
  });
  
  // 移除提示
  const hint = document.getElementById('clickCopyHint');
  if (hint) {
    hint.remove();
  }
  

  
  // 重新设置拖拽和编辑事件，确保新渲染的内容也有正确的事件
  setupDragAndDrop();
  
  console.log('已取消点击复制模式，编辑功能已恢复');
}

// 禁用所有编辑功能
function disableAllEditing() {
  // 隐藏所有工具栏
  hideAllSectionToolbars();
  
  // 清除所有内联编辑
  clearInlineEdit();
  
  // 关闭渐变编辑器
  hideGradientEditor();
  
  // 关闭背景图片编辑器
  contentSections.forEach(section => {
    if (section.isBackgroundEditing) {
  
    }
  });
  
  // 关闭图片属性面板
  closeInlineImageProperties();
  
  // 隐藏图层面板
  hideLayerPanel();
  
  // 取消选择模式
  cancelSelection();
  
  // 取消点击复制模式
  cancelClickCopyMode();
  
  // 清除浮动图片选择状态
  document.querySelectorAll('.floating-image').forEach(img => {
    img.style.borderColor = 'transparent';
    img.classList.remove('selected');
  });
  
  console.log('已禁用所有编辑功能');
}

// 复制区域
function duplicateSection(sectionId) {
  const originalSection = contentSections.find(s => s.id === sectionId);
  if (!originalSection) {
    console.error('找不到要复制的区域:', sectionId);
    return;
  }
  
  // 创建新的section对象，深拷贝所有属性
  const newSection = JSON.parse(JSON.stringify(originalSection));
  
  // 生成新的ID
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substr(2, 9);
  newSection.id = `section_${timestamp}_${randomId}`;
  
  // 修改标题，添加"副本"标识
  if (newSection.type === 'hero') {
    if (newSection.title) {
      newSection.title = newSection.title + ' (副本)';
    }
    if (newSection.subtitle) {
      newSection.subtitle = newSection.subtitle + ' (副本)';
    }
  } else {
    if (newSection.title) {
      newSection.title = newSection.title + ' (副本)';
    }
    if (newSection.content) {
      newSection.content = newSection.content + ' (副本)';
    }
  }
  
  // 复制表格数据（如果有）
  if (newSection.table) {
    newSection.table = JSON.parse(JSON.stringify(originalSection.table));
  }
  
  // 复制渐变背景设置（如果有）
  if (newSection.gradientBackground) {
    newSection.gradientBackground = JSON.parse(JSON.stringify(originalSection.gradientBackground));
  }
  
  // 复制Logo尺寸设置（如果有）
  if (originalSection.logoSize) {
    newSection.logoSize = originalSection.logoSize;
  }
  
  // 找到原section在数组中的位置，并在其正下方插入新section
  const originalIndex = contentSections.findIndex(s => s.id === sectionId);
  if (originalIndex !== -1) {
    contentSections.splice(originalIndex + 1, 0, newSection);
  } else {
    // 如果找不到原section，则添加到末尾
    contentSections.push(newSection);
  }
  
  // 重新渲染内容
  renderContent();
  updateContentStats();
  
  // 显示成功提示
  console.log('区域复制成功:', newSection.id);
  
  // 可选：显示用户友好的提示
  const sectionElement = document.querySelector(`[data-id="${newSection.id}"]`);
  if (sectionElement) {
    // 添加临时高亮效果
    sectionElement.style.boxShadow = '0 0 20px rgba(102, 126, 234, 0.8)';
    sectionElement.style.transform = 'scale(1.02)';
    sectionElement.style.transition = 'all 0.3s ease';
    
    setTimeout(() => {
      sectionElement.style.boxShadow = '';
      sectionElement.style.transform = '';
    }, 2000);
  }
  
  // 操作完成后只取消选择模式，保持编辑功能可用
  cancelSelection();
}

// 删除区域
function deleteSection(sectionId) {
  if (confirm('确定要删除这个区域吗？')) {
    contentSections = contentSections.filter(s => s.id !== sectionId);
    renderContent();
    updateContentStats();
    
    // 操作完成后只取消选择模式，保持编辑功能可用
    cancelSelection();
  }
}

// 更新内容统计
function updateContentStats() {
  const sectionCount = document.getElementById('sectionCount');
  const totalSections = document.getElementById('totalSections');
  const editableSections = document.getElementById('editableSections');
  
  // 更新区域计数
  sectionCount.textContent = `${contentSections.length} 个区域`;
  totalSections.textContent = contentSections.length;
  editableSections.textContent = contentSections.length;
}

// 更新区域字段（保留兼容性）
function updateSectionField(sectionId, field, value) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section[field] = value;
    renderContent();
  }
}

// 设置拖拽功能
function setupDragAndDrop() {
  const canvas = document.getElementById('canvas');
  const sections = canvas.querySelectorAll('[data-type="section"]');
  
  sections.forEach(section => {
    section.addEventListener('dragstart', handleDragStart);
    section.addEventListener('dragend', handleDragEnd);
    
    // 只有在非选择模式下才添加编辑点击事件
    if (!currentSelectionMode) {
      section.addEventListener('click', handleSectionClick);
    }
  });
  
  canvas.addEventListener('dragover', handleDragOver);
  canvas.addEventListener('drop', handleDrop);
  
  // 点击画布空白区域时取消选择
  canvas.addEventListener('click', function(e) {
    if (e.target === canvas) {
      clearSelection();
      // 清除浮动图片的选择状态
      document.querySelectorAll('.floating-image').forEach(img => {
        img.style.borderColor = 'transparent';
        // 移除显示类
        img.querySelector('.floating-image-controls').classList.remove('show');
        img.querySelector('.image-resize-handles').style.display = 'none';
      });
      // 关闭内联图片属性面板
      closeInlineImageProperties();
    }
  });
}

function handleDragStart(e) {
  
  // 在内容编辑模式下，不允许拖拽分区
  if (!isSectionEditMode) {
    e.preventDefault();
    e.stopPropagation();
    
    // 显示提示
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
      color: white;
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      z-index: 10001;
      box-shadow: 0 3px 10px rgba(255, 107, 107, 0.3);
      animation: slideDown 0.3s ease;
    `;
    notification.textContent = '请勾选"分区编辑模式"来拖拽区域';
    
    document.body.appendChild(notification);
    
    // 2秒后移除提示
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 2000);
    
    return;
  }
  
  draggedElement = e.target;
  e.target.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  
  // 清除选择状态，因为开始拖拽了
  clearSelection();
}

function handleDragEnd(e) {
  e.target.classList.remove('dragging');
  draggedElement = null;
}

function handleDragOver(e) {

  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e) {
  if (!draggedElement) return;
  e.preventDefault();
  
  const canvas = document.getElementById('canvas');
  const dropTarget = e.target.closest('[data-type="section"]');
  
  if (dropTarget && dropTarget !== draggedElement) {
    const draggedId = draggedElement.getAttribute('data-id');
    const targetId = dropTarget.getAttribute('data-id');
    
    // 重新排序数组
    const draggedIndex = contentSections.findIndex(s => s.id === draggedId);
    const targetIndex = contentSections.findIndex(s => s.id === targetId);
    
    const [draggedSection] = contentSections.splice(draggedIndex, 1);
    contentSections.splice(targetIndex, 0, draggedSection);
    
    renderContent();
    setupDragAndDrop();
  }
}

// 处理区域点击事件
function handleSectionClick(e) {
  // 如果点击的是编辑控件内的按钮，不处理选择逻辑
  if (e.target.closest('.edit-controls')) {
    return;
  }
  
  // 如果点击的是拖拽手柄，不处理选择逻辑
  if (e.target.closest('.drag-handle')) {
    return;
  }
  
  // 如果点击的是可编辑元素，不处理选择逻辑
  if (e.target.closest('[contenteditable="true"]')) {
    e.stopPropagation();
    return;
  }
  
  // 如果点击的是功能面板，不处理选择逻辑
  if (e.target.closest('.integrated-toolbar')) {
    return;
  }
  
  e.preventDefault();
  e.stopPropagation();
  
  const section = e.currentTarget;
  const sectionId = section.getAttribute('data-id');
  
  // 根据当前模式处理点击
  if (isMergeMode) {
    // 合并模式
    handleMergeClick(sectionId);
  } else if (isClickCopyMode) {
    // 点击复制模式
    duplicateSection(sectionId);
  } else if (currentSelectionMode) {
    // 选择模式（复制/删除/间距控制）
    handleSelectionMode(sectionId);
  } else {
    // 普通编辑模式
  editSection(sectionId);
  }
}

// 清除所有区域的选择状态
function clearSelection() {
  const sections = document.querySelectorAll('[data-type="section"]');
  sections.forEach(section => {
    section.classList.remove('selected');
    section.classList.remove('selected-for-merge');
  });
  
  // 清除所有内联编辑
  clearInlineEdit();
  
  // 清除图片编辑状态
  clearImageEdit();
}

// 清除所有选择状态（包括合并选择）
function clearAllSelections() {
  clearSelection();
  selectedSectionsForMerge = [];
  
  // 只在非合并模式下移除合并提示
  if (!isMergeMode) {
    const mergeHint = document.getElementById('mergeHint');
    if (mergeHint) {
      mergeHint.remove();
    }
  }
}

// 保存编辑
function saveEdit() {
  if (!currentEditingElement) return;
  
  const input = document.getElementById('editInput');
  const textarea = document.getElementById('editTextarea');
  
  if (currentEditingElement.type === 'hero') {
    currentEditingElement.title = input.value;
    currentEditingElement.subtitle = textarea.value;
  } else {
    currentEditingElement.title = input.value;
    currentEditingElement.content = textarea.value;
  }
  
  renderContent();
  updateContentStats();
  setupDragAndDrop();
  closeEditDialog();
}

// 关闭编辑对话框
function closeEditDialog() {
  document.getElementById('editDialog').classList.remove('show');
  document.getElementById('overlay').classList.remove('show');
  currentEditingElement = null;
  
  // 重置输入框
  const input = document.getElementById('editInput');
  const textarea = document.getElementById('editTextarea');
  input.value = '';
  textarea.value = '';
}

// 保存配置


// 自动加载保存的配置
function loadSavedConfig() {
  // 直接使用默认内容，不加载localStorage
  contentSections = JSON.parse(JSON.stringify(defaultContent));
  console.log('使用默认内容，区域数量:', contentSections.length);
}

// 重置配置
function resetConfig() {
  if (confirm('确定要重置为默认配置吗？这将清除所有自定义内容。')) {
    contentSections = JSON.parse(JSON.stringify(defaultContent));
    floatingImages = [];
    imageCounter = 0;
    
    // 清除所有浮动图片
    document.querySelectorAll('.floating-image').forEach(img => img.remove());
    
    renderContent();
    updateContentStats();
    setupDragAndDrop();
  }
}

// 导出图片
function exportImage() {
  console.log('开始导出完整长图...');
  
  // 获取canvas元素
  const canvas = document.getElementById('canvas');
  const canvasWrapper = document.querySelector('.canvas-wrapper');
  
  // 保存原始样式
  const originalWrapperHeight = canvasWrapper.style.height;
  const originalWrapperOverflow = canvasWrapper.style.overflow;
  const originalCanvasHeight = canvas.style.height;
  
  // 保存所有区域的原始样式
  const sections = canvas.querySelectorAll('.section');
  const originalSectionStyles = [];
  sections.forEach((section, index) => {
    originalSectionStyles[index] = {
      boxShadow: section.style.boxShadow,
      border: section.style.border,
      backgroundColor: section.style.backgroundColor,
      outline: section.style.outline,
      classList: section.classList.toString()
    };
  });
  
  // 临时修改样式以显示完整内容
  canvasWrapper.style.height = 'auto';
  canvasWrapper.style.overflow = 'visible';
  canvas.style.height = 'auto';
  
  // 移除编辑时的视觉区分样式
  sections.forEach(section => {
    section.style.boxShadow = 'none';
    section.style.border = 'none';
    section.style.backgroundColor = 'transparent';
    section.style.outline = 'none';
    // 移除编辑模式的所有样式
    section.classList.remove('edit-mode');
    section.style.borderBottom = 'none';
    section.style.margin = '0';
    section.style.paddingTop = '40px'; // 恢复正常padding
  });
  
  // 移除所有编辑相关的样式
  const editModeElements = canvas.querySelectorAll('.edit-mode');
  editModeElements.forEach(element => {
    element.classList.remove('edit-mode');
  });
  
  // 移除所有阴影和边框
  const allElements = canvas.querySelectorAll('*');
  allElements.forEach(element => {
    const computedStyle = window.getComputedStyle(element);
    if (computedStyle.boxShadow !== 'none') {
      element.style.boxShadow = 'none';
    }
    if (computedStyle.border !== 'none' && computedStyle.border !== '0px none') {
      element.style.border = 'none';
    }
  });
  
  // 准备导出 - 确保所有素材正确显示
  if (window.prepareForExport) {
    window.prepareForExport();
  }
  
  // 等待DOM更新
  setTimeout(() => {
    console.log('开始html2canvas渲染...');
    
    // 使用优化的html2canvas配置
    html2canvas(canvas, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: true, // 开启日志以便调试
      foreignObjectRendering: true, // 支持SVG
      removeContainer: false,
      onclone: function(clonedDoc) {
        console.log('克隆文档完成');
        // 在克隆的文档中确保样式正确
        const clonedCanvas = clonedDoc.getElementById('canvas');
        if (clonedCanvas) {
          clonedCanvas.style.height = 'auto';
          clonedCanvas.style.overflow = 'visible';
          clonedCanvas.style.transform = 'none';
          clonedCanvas.style.filter = 'none';
        }
        
        // 在克隆的文档中移除所有编辑样式
        const clonedSections = clonedCanvas.querySelectorAll('.section');
        clonedSections.forEach(section => {
          section.style.boxShadow = 'none';
          section.style.border = 'none';
          section.style.backgroundColor = 'transparent';
          section.style.outline = 'none';
          section.classList.remove('edit-mode');
          section.style.borderBottom = 'none';
          section.style.margin = '0';
          section.style.paddingTop = '40px';
        });
        
        // 确保SVG图片在克隆文档中可见
        const clonedSvgImages = clonedCanvas.querySelectorAll('img[src*="data:image/svg+xml"]');
        clonedSvgImages.forEach(img => {
          img.style.display = 'block';
          img.style.visibility = 'visible';
          img.style.opacity = '1';
        });
      }
    }).then(canvas => {
      console.log('导出完成，图片尺寸:', canvas.width, 'x', canvas.height);
      
      // 检查canvas是否有内容
      const ctx = canvas.getContext('2d');
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hasContent = imageData.data.some(pixel => pixel !== 0);
      
      if (!hasContent) {
        console.error('导出的canvas是空的！');
        alert('导出失败：生成的图片是空的，请检查内容是否正确显示。');
        return;
      }
      
      // 创建下载链接
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png', 1.0);
      link.download = 'h5_layout.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
        }
      });
      
      console.log('导出完成，样式已恢复');
    }).catch(error => {
      console.error('导出失败:', error);
      alert('导出失败：' + error.message);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
          // 恢复classList
          if (originalSectionStyles[index].classList) {
            section.className = originalSectionStyles[index].classList;
          }
        }
      });
    });
  }, 200); // 增加等待时间
}

// 导出高质量图片
function exportHighQualityImage() {
  console.log('开始导出高质量长图...');
  
  const canvas = document.getElementById('canvas');
  const canvasWrapper = document.querySelector('.canvas-wrapper');
  
  // 保存原始样式
  const originalWrapperHeight = canvasWrapper.style.height;
  const originalWrapperOverflow = canvasWrapper.style.overflow;
  const originalCanvasHeight = canvas.style.height;
  
  // 保存所有区域的原始样式
  const sections = canvas.querySelectorAll('.section');
  const originalSectionStyles = [];
  sections.forEach((section, index) => {
    originalSectionStyles[index] = {
      boxShadow: section.style.boxShadow,
      border: section.style.border,
      backgroundColor: section.style.backgroundColor,
      outline: section.style.outline
    };
  });
  
  // 临时修改样式以显示完整内容
  canvasWrapper.style.height = 'auto';
  canvasWrapper.style.overflow = 'visible';
  canvas.style.height = 'auto';
  
  // 移除编辑时的视觉区分样式
  sections.forEach(section => {
    section.style.boxShadow = 'none';
    section.style.border = 'none';
    section.style.backgroundColor = 'transparent';
    section.style.outline = 'none';
  });
  
  // 准备导出 - 确保所有素材正确显示
  if (window.prepareForExport) {
    window.prepareForExport();
  }
  
  setTimeout(() => {
    console.log('开始html2canvas高质量渲染...');
    
    // 使用简化的html2canvas配置
    html2canvas(canvas, {
      scale: 3, // 更高的分辨率
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: true, // 开启日志以便调试
      onclone: function(clonedDoc) {
        console.log('克隆文档完成');
        // 在克隆的文档中确保样式正确
        const clonedCanvas = clonedDoc.getElementById('canvas');
        if (clonedCanvas) {
          clonedCanvas.style.height = 'auto';
          clonedCanvas.style.overflow = 'visible';
        }
      }
    }).then(canvas => {
      console.log('高质量导出完成，图片尺寸:', canvas.width, 'x', canvas.height);
      
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png', 1.0);
      link.download = 'h5_layout_hq.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
        }
      });
      
      console.log('高质量导出完成，样式已恢复');
    }).catch(error => {
      console.error('高质量导出失败:', error);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
        }
      });
    });
  }, 100);
}

// 导出JPEG格式
function exportJPEGImage() {
  console.log('开始导出JPEG长图...');
  
  const canvas = document.getElementById('canvas');
  const canvasWrapper = document.querySelector('.canvas-wrapper');
  
  // 保存原始样式
  const originalWrapperHeight = canvasWrapper.style.height;
  const originalWrapperOverflow = canvasWrapper.style.overflow;
  const originalCanvasHeight = canvas.style.height;
  
  // 保存所有区域的原始样式
  const sections = canvas.querySelectorAll('.section');
  const originalSectionStyles = [];
  sections.forEach((section, index) => {
    originalSectionStyles[index] = {
      boxShadow: section.style.boxShadow,
      border: section.style.border,
      backgroundColor: section.style.backgroundColor,
      outline: section.style.outline
    };
  });
  
  // 临时修改样式以显示完整内容
  canvasWrapper.style.height = 'auto';
  canvasWrapper.style.overflow = 'visible';
  canvas.style.height = 'auto';
  
  // 移除编辑时的视觉区分样式
  sections.forEach(section => {
    section.style.boxShadow = 'none';
    section.style.border = 'none';
    section.style.backgroundColor = 'transparent';
    section.style.outline = 'none';
  });
  
  // 准备导出 - 确保所有素材正确显示
  if (window.prepareForExport) {
    window.prepareForExport();
  }
  
  setTimeout(() => {
    console.log('开始html2canvas JPEG渲染...');
    
    html2canvas(canvas, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: true, // 开启日志以便调试
      onclone: function(clonedDoc) {
        console.log('克隆文档完成');
        // 在克隆的文档中确保样式正确
        const clonedCanvas = clonedDoc.getElementById('canvas');
        if (clonedCanvas) {
          clonedCanvas.style.height = 'auto';
          clonedCanvas.style.overflow = 'visible';
        }
      }
    }).then(canvas => {
      console.log('JPEG导出完成，图片尺寸:', canvas.width, 'x', canvas.height);
      
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/jpeg', 0.9);
      link.download = 'h5_layout.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
        }
      });
      
      console.log('JPEG导出完成，样式已恢复');
    }).catch(error => {
      console.error('JPEG导出失败:', error);
      
      // 恢复原始样式
      canvasWrapper.style.height = originalWrapperHeight;
      canvasWrapper.style.overflow = originalWrapperOverflow;
      canvas.style.height = originalCanvasHeight;
      
      // 恢复区域样式
      sections.forEach((section, index) => {
        if (originalSectionStyles[index]) {
          section.style.boxShadow = originalSectionStyles[index].boxShadow;
          section.style.border = originalSectionStyles[index].border;
          section.style.backgroundColor = originalSectionStyles[index].backgroundColor;
          section.style.outline = originalSectionStyles[index].outline;
        }
      });
    });
  }, 100);
}

// 全屏预览
function toggleFullscreen() {
  const canvas = document.getElementById('canvas');
  
  if (!document.fullscreenElement) {
    canvas.requestFullscreen().catch(err => {
      console.log('全屏请求失败:', err);
    });
  } else {
    document.exitFullscreen();
  }
}

// 设置事件监听器
function setupEventListeners() {
  // 点击遮罩关闭对话框
  document.getElementById('overlay').addEventListener('click', closeEditDialog);
  
  // 点击文档其他地方时清除选择状态
  document.addEventListener('click', function(e) {
    if (!e.target.closest('.canvas') && !e.target.closest('.edit-dialog') && !e.target.closest('.inline-image-properties')) {
      clearSelection();
      // 关闭内联图片属性面板
      closeInlineImageProperties();
    }
  });
  
  // 键盘快捷键
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      // 如果有正在编辑的元素，完成编辑
      const editingElement = document.querySelector('[contenteditable="true"]');
      if (editingElement) {
        const sectionElement = editingElement.closest('[data-type="section"]');
        if (sectionElement) {
          finishEdit(sectionElement.getAttribute('data-id'));
        }
      } else {
        // 关闭内联图片属性面板
        closeInlineImageProperties();
        closeEditDialog();
        clearSelection();
      }
    }
    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      if (currentEditingElement) {
        saveEdit();
      }
    }
  });
}

// 测试zIndex功能
function testZIndex(imageId) {
  const imageData = floatingImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  console.log('=== 测试zIndex功能 ===');
  console.log('当前图片:', imageId);
  console.log('当前zIndex:', imageData.zIndex);
  console.log('所有图片zIndex:', floatingImages.map(img => ({id: img.id, zIndex: img.zIndex})));
  
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    console.log('DOM元素zIndex:', imageElement.style.zIndex);
    console.log('DOM元素计算样式zIndex:', window.getComputedStyle(imageElement).zIndex);
  }
  
  // 测试置顶
  console.log('测试置顶...');
  bringToFront(imageId);
  
  setTimeout(() => {
    console.log('置顶后zIndex:', imageData.zIndex);
    console.log('置顶后DOM zIndex:', imageElement.style.zIndex);
  }, 100);
}

// 测试层级管理系统
function testLayerManager() {
  console.log('=== 测试层级管理系统 ===');
  console.log('所有图层:', globalLayerManager.getAllLayers());
  console.log('图层数量:', globalLayerManager.layers.length);
  console.log('下一个zIndex:', globalLayerManager.nextZIndex);
}

// 显示层级信息
function showLayerInfo() {
  const layers = globalLayerManager.getAllLayers();
  console.log('=== 层级信息 ===');
  layers.forEach((layer, index) => {
    console.log(`${index + 1}. ${layer.name} (${layer.type}) - zIndex: ${layer.zIndex}`);
  });
}

// 调试当前状态
function debugCurrentState() {
  console.log('=== 调试当前状态 ===');
  
  // 检查选中的图片
  const selectedImages = document.querySelectorAll('.floating-image.selected');
  console.log('选中的图片数量:', selectedImages.length);
  selectedImages.forEach((img, index) => {
    console.log(`选中图片 ${index + 1}:`, img.id);
  });
  
  // 检查内联属性面板
  const inlinePanel = document.getElementById('inlineImageProperties');
  console.log('内联属性面板存在:', !!inlinePanel);
  if (inlinePanel) {
    console.log('内联属性面板内容:', inlinePanel.innerHTML.substring(0, 200) + '...');
  }
  
  // 检查右侧属性面板
  const propertiesContent = document.getElementById('propertiesContent');
  console.log('右侧属性面板内容:', propertiesContent?.innerHTML.substring(0, 200) + '...');
  
  // 检查图片数据
  console.log('所有图片数据:', floatingImages);
}

// 调试背景图片状态
function debugBackgroundImage() {
  console.log('=== 调试背景图片状态 ===');
  
  // 检查所有图片的zIndex
  floatingImages.forEach(img => {
    const imageElement = document.getElementById(img.id);
    const computedZIndex = imageElement ? window.getComputedStyle(imageElement).zIndex : 'N/A';
    console.log(`图片 ${img.name} (${img.id}):`);
    console.log(`  - 数据zIndex: ${img.zIndex}`);
    console.log(`  - 计算zIndex: ${computedZIndex}`);
    console.log(`  - 可见性: ${img.visible}`);
    console.log(`  - 显示状态: ${imageElement ? imageElement.style.display : 'N/A'}`);
  });
  
  // 检查全局层级管理器
  console.log('全局层级管理器状态:', globalLayerManager.getAllLayers());
}

// 强制显示所有背景图片
function forceShowBackgroundImages() {
  console.log('=== 强制显示所有背景图片 ===');
  
  floatingImages.forEach(img => {
    if (img.zIndex === 50) {
      const imageElement = document.getElementById(img.id);
      if (imageElement) {
        console.log(`强制显示背景图片: ${img.name}`);
        imageElement.classList.add('background-image');
        imageElement.style.display = 'block';
        imageElement.style.visibility = 'visible';
        imageElement.style.opacity = '1';
        imageElement.style.zIndex = '50';
        imageElement.style.pointerEvents = 'auto';
      }
    }
  });
}

// 测试新的层级关系
function testNewLayerOrder() {
  console.log('=== 测试新的层级关系 ===');
  
  // 检查各个元素的z-index
  const hero = document.querySelector('.hero');
  const section = document.querySelector('.section');
  const heroTitle = document.querySelector('.hero-title');
  const backgroundImages = document.querySelectorAll('.floating-image.background-image');
  
  console.log('Hero区域z-index:', hero ? window.getComputedStyle(hero).zIndex : 'N/A');
  console.log('Section区域z-index:', section ? window.getComputedStyle(section).zIndex : 'N/A');
  console.log('Hero标题z-index:', heroTitle ? window.getComputedStyle(heroTitle).zIndex : 'N/A');
  
  backgroundImages.forEach((img, index) => {
    console.log(`背景图片 ${index + 1} z-index:`, window.getComputedStyle(img).zIndex);
  });
  
  console.log('层级关系应该是: 渐变色块(10) < 背景图片(50) < 文字内容(100)');
}

// 测试按钮点击事件
function testButtonClicks() {
  console.log('=== 测试按钮点击事件 ===');
  
  const images = document.querySelectorAll('.floating-image');
  console.log('找到图片数量:', images.length);
  
  images.forEach((image, index) => {
    console.log(`图片 ${index + 1}:`, image.id);
    
    const buttons = image.querySelectorAll('.control-buttons button');
    console.log(`  按钮数量: ${buttons.length}`);
    
    buttons.forEach((btn, btnIndex) => {
      console.log(`    按钮 ${btnIndex + 1}:`, btn.className, btn.textContent);
      
      // 检查按钮是否有点击事件监听器
      const hasClickListeners = btn.onclick !== null || 
                               btn._clickListeners || 
                               btn.addEventListener;
      
      console.log(`      有点击事件:`, hasClickListeners);
      
      // 手动触发点击事件测试
      btn.addEventListener('click', function(e) {
        console.log(`按钮 ${btn.className} 被点击!`);
      });
    });
  });
}

// 简单调试函数
function debugButtons() {
  console.log('=== 简单按钮调试 ===');
  
  // 检查所有按钮
  const allButtons = document.querySelectorAll('.floating-image .control-buttons button');
  console.log('总按钮数量:', allButtons.length);
  
  allButtons.forEach((btn, index) => {
    console.log(`按钮 ${index + 1}:`, {
      className: btn.className,
      textContent: btn.textContent,
      onclick: btn.onclick,
      style: btn.style.cssText
    });
  });
  
  // 尝试手动添加点击事件
  allButtons.forEach((btn, index) => {
    btn.onclick = function(e) {
      e.stopPropagation();
      console.log(`按钮 ${btn.className} 被点击!`);
      
      // 根据按钮类型执行相应操作
      const imageId = btn.getAttribute('data-image-id');
      if (!imageId) return;
      
      switch(btn.className) {
        case 'edit-btn':
          console.log('执行编辑操作');
          showImageEditor(imageId);
          break;
        case 'delete-btn':
          console.log('执行删除操作');
          deleteFloatingImage(imageId);
          break;
        case 'bring-front-btn':
          console.log('执行置顶操作');
          bringToFront(imageId);
          break;
        case 'send-back-btn':
          console.log('执行置底操作');
          sendToBack(imageId);
          break;
        case 'background-btn':
          console.log('执行设为背景操作');
          setAsBackground(imageId);
          break;
      }
    };
  });
  
  console.log('已为所有按钮添加点击事件');
}

// 改变主标题对齐方式
function changeTitleAlign(sectionId, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.titleAlign = align;
    applySectionStyles(sectionId);
    
    // 更新对齐按钮状态
    const alignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeTitleAlign"]`);
    alignmentButtons.forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-align') === align) {
        btn.classList.add('active');
      }
    });
  }
}

// 改变副标题对齐方式
function changeSubtitleAlign(sectionId, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.subtitleAlign = align;
    applySectionStyles(sectionId);
    
    // 更新对齐按钮状态
    const alignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSubtitleAlign"]`);
    alignmentButtons.forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-align') === align) {
        btn.classList.add('active');
      }
    });
  }
}

// 改变区域标题对齐方式
function changeSectionTitleAlign(sectionId, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionTitleAlign = align;
    applySectionStyles(sectionId);
    
    // 更新对齐按钮状态
    const alignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSectionTitleAlign"]`);
    alignmentButtons.forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-align') === align) {
        btn.classList.add('active');
      }
    });
  }
}

// 改变区域内容对齐方式
function changeSectionContentAlign(sectionId, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.sectionContentAlign = align;
    applySectionStyles(sectionId);
    
    // 更新对齐按钮状态
    const alignmentButtons = document.querySelectorAll(`.integrated-toolbar[data-section-id="${sectionId}"] .align-btn[onclick*="changeSectionContentAlign"]`);
    alignmentButtons.forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-align') === align) {
        btn.classList.add('active');
      }
    });
  }
}

// 更改合并区域标题对齐方式
function changeMergedSectionTitleAlign(sectionId, sectionIndex, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.originalSections || !section.originalSections[sectionIndex]) return;
  
  section.originalSections[sectionIndex].titleAlign = align;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const titleElements = sectionElement.querySelectorAll('.hero-title, .section-title-bar, .content-title');
    if (titleElements[sectionIndex]) {
      titleElements[sectionIndex].style.textAlign = align;
    }
  }
}

// 更改合并区域内容对齐方式
function changeMergedSectionContentAlign(sectionId, sectionIndex, align) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.originalSections || !section.originalSections[sectionIndex]) return;
  
  section.originalSections[sectionIndex].contentAlign = align;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const contentElements = sectionElement.querySelectorAll('.text, .hero-subtitle');
    if (contentElements[sectionIndex]) {
      contentElements[sectionIndex].style.textAlign = align;
    }
  }
}

// 移除合并区域Logo
function removeMergedLogo(sectionId, sectionIndex) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.originalSections || !section.originalSections[sectionIndex]) return;
  
  section.originalSections[sectionIndex].logo = '';
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const logoElements = sectionElement.querySelectorAll('.logo img');
    if (logoElements[sectionIndex]) {
      logoElements[sectionIndex].src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjUwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNlZWVlZWUiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+TG9nbzwvdGV4dD48L3N2Zz4=';
    }
  }
}

// 更改合并区域Logo尺寸
function changeMergedLogoSize(sectionId, sectionIndex, size) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.originalSections || !section.originalSections[sectionIndex]) return;
  
  const sizeMap = {
    'small': 30,
    'medium': 50,
    'large': 80,
    'xlarge': 120
  };
  
  if (size === 'custom') {
    // 显示自定义尺寸输入框
    const customInput = document.querySelector(`[data-id="${sectionId}"] .toolbar-number`);
    if (customInput) {
      customInput.style.display = 'inline-block';
      customInput.focus();
    }
    return;
  }
  
  section.originalSections[sectionIndex].logoSize = sizeMap[size] || 50;
  applyMergedLogoStyles(sectionId, sectionIndex);
}

// 应用合并区域Logo样式
function applyMergedLogoStyles(sectionId, sectionIndex) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.originalSections || !section.originalSections[sectionIndex]) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    const logoElements = sectionElement.querySelectorAll('.logo img');
    if (logoElements[sectionIndex]) {
      const originalSection = section.originalSections[sectionIndex];
      logoElements[sectionIndex].style.height = (originalSection.logoSize || 50) + 'px';
      logoElements[sectionIndex].style.width = 'auto';
    }
  }
}



// 图片控制按钮处理函数
function handleEditBtnClick(imageId) {
  console.log('编辑按钮被点击:', imageId);
  showImageEditor(imageId);
  
  // 同时更新右侧面板的属性内容
  setTimeout(() => {
    updatePropertiesContent();
  }, 100);
}

function handleDeleteBtnClick(imageId) {
  console.log('删除按钮被点击:', imageId);
  deleteFloatingImage(imageId);
}

function handleBringFrontBtnClick(imageId) {
  console.log('置顶按钮被点击:', imageId);
  bringToFront(imageId);
}

function handleSendBackBtnClick(imageId) {
  console.log('置底按钮被点击:', imageId);
  sendToBack(imageId);
}

function handleBackgroundBtnClick(imageId) {
  console.log('背景按钮被点击:', imageId);
  setAsBackground(imageId);
}

// 测试层级功能
function testLayerFunctions(imageId) {
  console.log(`=== 测试图片 ${imageId} 的层级功能 ===`);
  
  const imageData = floatingImages.find(img => img.id === imageId);
  const imageElement = document.getElementById(imageId);
  const layer = globalLayerManager.layers.find(l => l.id === imageId);
  
  console.log('图片数据:', imageData);
  console.log('图片元素:', imageElement);
  console.log('层级数据:', layer);
  
  if (imageElement) {
    console.log('当前z-index:', imageElement.style.zIndex);
    console.log('计算后的z-index:', window.getComputedStyle(imageElement).zIndex);
  }
  
  // 测试置底功能
  console.log('--- 测试置底功能 ---');
  sendToBack(imageId);
  
  setTimeout(() => {
    console.log('置底后的z-index:', imageElement.style.zIndex);
    console.log('置底后的计算z-index:', window.getComputedStyle(imageElement).zIndex);
  }, 100);
}

// 测试按钮点击
function testButtonClick(imageId, buttonType) {
  console.log(`测试${buttonType}按钮点击:`, imageId);
  
  const imageElement = document.getElementById(imageId);
  if (!imageElement) {
    console.error('找不到图片元素:', imageId);
    return;
  }
  
  const button = imageElement.querySelector(`.${buttonType}-btn`);
  if (!button) {
    console.error(`找不到${buttonType}按钮`);
    return;
  }
  
  console.log('按钮元素:', button);
  console.log('按钮onclick:', button.onclick);
  console.log('按钮样式:', button.style.cssText);
  console.log('按钮计算样式:', window.getComputedStyle(button));
  
  // 模拟点击
  button.click();
}

// 调试图片控制面板
function debugImageControls(imageId) {
  const imageElement = document.getElementById(imageId);
  if (!imageElement) {
    console.error('找不到图片元素:', imageId);
    return;
  }
  
  const controlsPanel = imageElement.querySelector('.image-controls-panel');
  const buttons = imageElement.querySelectorAll('.control-buttons button');
  
  console.log('=== 图片控制面板调试信息 ===');
  console.log('图片元素:', imageElement);
  console.log('控制面板:', controlsPanel);
  console.log('按钮数量:', buttons.length);
  
  buttons.forEach((btn, index) => {
    console.log(`按钮 ${index + 1}:`, {
      element: btn,
      className: btn.className,
      onclick: btn.onclick,
      style: btn.style.cssText,
      computedStyle: window.getComputedStyle(btn),
      rect: btn.getBoundingClientRect(),
      display: window.getComputedStyle(btn).display,
      visibility: window.getComputedStyle(btn).visibility,
      opacity: window.getComputedStyle(btn).opacity,
      pointerEvents: window.getComputedStyle(btn).pointerEvents
    });
  });
  
  if (controlsPanel) {
    console.log('控制面板样式:', controlsPanel.style.cssText);
    console.log('控制面板计算样式:', window.getComputedStyle(controlsPanel));
    console.log('控制面板位置:', controlsPanel.getBoundingClientRect());
  }
  
  // 检查是否有其他元素覆盖
  const rect = imageElement.getBoundingClientRect();
  const elementsAtPoint = document.elementsFromPoint(
    rect.left + rect.width / 2,
    rect.top - 25
  );
  
  console.log('控制面板位置处的元素:', elementsAtPoint);
  
  // 检查控制面板是否可见
  if (controlsPanel) {
    const panelRect = controlsPanel.getBoundingClientRect();
    console.log('控制面板边界:', panelRect);
    console.log('控制面板是否在视口内:', 
      panelRect.top >= 0 && 
      panelRect.left >= 0 && 
      panelRect.bottom <= window.innerHeight && 
      panelRect.right <= window.innerWidth
    );
  }
}

// 显示渐变背景编辑器
function showGradientEditor(sectionId) {
  console.log('showGradientEditor被调用:', sectionId);
  try {
    currentEditingSectionId = sectionId;
    const section = content.find(s => s.id === sectionId);
    if (!section) {
      console.error('找不到section:', sectionId);
      return;
    }
    console.log('找到section:', section);
  
  // 确保有渐变背景配置
  if (!section.gradientBackground) {
    // 从现有的CSS背景中提取渐变信息
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    let existingGradient = null;
    
    if (sectionElement) {
      const computedStyle = window.getComputedStyle(sectionElement);
      const background = computedStyle.background || computedStyle.backgroundImage;
      
      if (background && background.includes('gradient')) {
        // 解析现有的渐变
        existingGradient = parseGradientFromCSS(background);
      }
    }
    
    section.gradientBackground = existingGradient || {
      enabled: true,
      type: 'linear',
      direction: 'to bottom',
      colors: ['#ffffff', '#eaf4fc'],
      stops: [0, 100]
    };
  }
  
  // 创建渐变编辑器HTML
  const editorHTML = `
    <div class="gradient-editor-overlay">
      <div class="gradient-editor">
        <div class="editor-header">
          <h3>渐变背景编辑器</h3>
          <button class="close-btn" onclick="closeGradientEditor()">×</button>
        </div>
        <div class="editor-content">
          <div class="gradient-preview" id="gradientPreview"></div>
          
          <div class="gradient-controls">
            <div class="control-group">
              <label>渐变类型:</label>
              <select id="gradientType" onchange="updateGradientPreview('${sectionId}')">
                <option value="linear" ${section.gradientBackground.type === 'linear' ? 'selected' : ''}>线性渐变</option>
                <option value="radial" ${section.gradientBackground.type === 'radial' ? 'selected' : ''}>径向渐变</option>
              </select>
            </div>
            
            <div class="control-group" id="directionGroup">
              <label>方向:</label>
              <select id="gradientDirection" onchange="updateGradientPreview('${sectionId}')">
                <option value="to bottom" ${section.gradientBackground.direction === 'to bottom' ? 'selected' : ''}>向下</option>
                <option value="to top" ${section.gradientBackground.direction === 'to top' ? 'selected' : ''}>向上</option>
                <option value="to right" ${section.gradientBackground.direction === 'to right' ? 'selected' : ''}>向右</option>
                <option value="to left" ${section.gradientBackground.direction === 'to left' ? 'selected' : ''}>向左</option>
                <option value="to bottom right" ${section.gradientBackground.direction === 'to bottom right' ? 'selected' : ''}>右下</option>
                <option value="to bottom left" ${section.gradientBackground.direction === 'to bottom left' ? 'selected' : ''}>左下</option>
                <option value="to top right" ${section.gradientBackground.direction === 'to top right' ? 'selected' : ''}>右上</option>
                <option value="to top left" ${section.gradientBackground.direction === 'to top left' ? 'selected' : ''}>左上</option>
              </select>
            </div>
            
            <div class="control-group">
              <label>颜色停止点:</label>
              <div id="colorStopsContainer">
                ${generateColorStopsHTML(section.gradientBackground)}
              </div>
              <button onclick="addColorStop('${sectionId}')" class="add-color-btn">+ 添加颜色</button>
            </div>
          </div>
        </div>
        <div class="editor-footer">
          <button onclick="applyGradientBackground('${sectionId}')" class="apply-btn">应用</button>
          <button onclick="closeGradientEditor()" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  `;
  
  // 添加到页面
  document.body.insertAdjacentHTML('beforeend', editorHTML);
  console.log('渐变编辑器HTML已添加到页面');
  
  // 更新预览
  updateGradientPreview(sectionId);
  console.log('渐变预览已更新');
  } catch (error) {
    console.error('showGradientEditor错误:', error);
    alert('渐变编辑器出错: ' + error.message);
  }
}

// 更新渐变预览
function updateGradientPreview(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const type = document.getElementById('gradientType').value;
  const direction = document.getElementById('gradientDirection').value;
  
  // 生成渐变样式
  let gradientStyle = '';
  if (type === 'linear') {
    const colorStops = section.gradientBackground.colors.map((color, index) => 
      `${color} ${section.gradientBackground.stops[index]}%`
    ).join(', ');
    gradientStyle = `linear-gradient(${direction}, ${colorStops})`;
  } else {
    const colorStops = section.gradientBackground.colors.map((color, index) => 
      `${color} ${section.gradientBackground.stops[index]}%`
    ).join(', ');
    gradientStyle = `radial-gradient(circle, ${colorStops})`;
  }
  
  // 更新预览
  const preview = document.getElementById('gradientPreview');
  if (preview) {
    preview.style.background = gradientStyle;
  }
  
  // 实时更新区域背景
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    sectionElement.style.background = gradientStyle;
  }
  
  // 更新section数据
  section.gradientBackground.type = type;
  section.gradientBackground.direction = direction;
}

// 生成颜色停止点HTML
function generateColorStopsHTML(gradient) {
  let html = '';
  gradient.colors.forEach((color, index) => {
    html += `
      <div class="color-stop-item">
        <input type="color" id="color${index}" value="${color}" onchange="updateGradientPreviewFromStops()">
        <input type="range" id="stop${index}" min="0" max="100" value="${gradient.stops[index]}" onchange="updateGradientPreviewFromStops()">
        <span id="stop${index}Value">${gradient.stops[index]}%</span>
        ${index > 1 ? `<button onclick="removeColorStop(${index})" class="remove-color-btn">×</button>` : ''}
      </div>
    `;
  });
  return html;
}

// 添加颜色停止点
function addColorStop(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 添加新的颜色和位置
  section.gradientBackground.colors.push('#ffffff');
  section.gradientBackground.stops.push(50);
  
  // 重新生成HTML
  const container = document.getElementById('colorStopsContainer');
  if (container) {
    container.innerHTML = generateColorStopsHTML(section.gradientBackground);
  }
  
  // 实时更新预览和区域背景
  updateGradientPreviewFromStops();
}

// 移除颜色停止点
function removeColorStop(index) {
  const section = contentSections.find(s => s.id === currentEditingSectionId);
  if (!section || section.gradientBackground.colors.length <= 2) return;
  
  section.gradientBackground.colors.splice(index, 1);
  section.gradientBackground.stops.splice(index, 1);
  
  // 重新生成HTML
  const container = document.getElementById('colorStopsContainer');
  if (container) {
    container.innerHTML = generateColorStopsHTML(section.gradientBackground);
  }
  
  // 实时更新预览和区域背景
  updateGradientPreviewFromStops();
}

// 从停止点更新渐变预览
function updateGradientPreviewFromStops() {
  console.log('updateGradientPreviewFromStops被调用');
  const section = contentSections.find(s => s.id === currentEditingSectionId);
  if (!section) {
    console.error('找不到section:', currentEditingSectionId);
    return;
  }
  
  const type = document.getElementById('gradientType').value;
  const direction = document.getElementById('gradientDirection').value;
  
  console.log('当前设置:', { type, direction });
  
  // 收集所有颜色和位置
  const colors = [];
  const stops = [];
  
  section.gradientBackground.colors.forEach((color, index) => {
    const colorInput = document.getElementById(`color${index}`);
    const stopInput = document.getElementById(`stop${index}`);
    const stopValue = document.getElementById(`stop${index}Value`);
    
    console.log(`检查元素 ${index}:`, { colorInput, stopInput, stopValue });
    
    if (colorInput && stopInput) {
      colors.push(colorInput.value);
      stops.push(parseInt(stopInput.value));
      if (stopValue) {
        stopValue.textContent = stopInput.value + '%';
      }
    }
  });
  
  console.log('收集到的颜色和位置:', { colors, stops });
  
  // 更新section数据
  section.gradientBackground.colors = colors;
  section.gradientBackground.stops = stops;
  
  // 生成渐变样式
  let gradientStyle = '';
  if (type === 'linear') {
    const colorStops = colors.map((color, index) => `${color} ${stops[index]}%`).join(', ');
    gradientStyle = `linear-gradient(${direction}, ${colorStops})`;
  } else {
    const colorStops = colors.map((color, index) => `${color} ${stops[index]}%`).join(', ');
    gradientStyle = `radial-gradient(circle, ${colorStops})`;
  }
  
  console.log('生成的渐变样式:', gradientStyle);
  
  // 更新预览
  const preview = document.getElementById('gradientPreview');
  if (preview) {
    preview.style.background = gradientStyle;
    console.log('预览已更新');
  } else {
    console.error('找不到预览元素');
  }
  
  // 实时更新区域背景
  const sectionElement = document.querySelector(`[data-id="${currentEditingSectionId}"]`);
  if (sectionElement) {
    sectionElement.style.background = gradientStyle;
    console.log('区域背景已实时更新');
  }
}

// 应用渐变背景
function applyGradientBackground(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 更新section元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement && section.gradientBackground && section.gradientBackground.enabled) {
    const gradient = section.gradientBackground;
    let gradientStyle = '';
    
    if (gradient.type === 'linear') {
      const colorStops = gradient.colors.map((color, index) => 
        `${color} ${gradient.stops[index]}%`
      ).join(', ');
      gradientStyle = `linear-gradient(${gradient.direction}, ${colorStops})`;
    } else if (gradient.type === 'radial') {
      const colorStops = gradient.colors.map((color, index) => 
        `${color} ${gradient.stops[index]}%`
      ).join(', ');
      gradientStyle = `radial-gradient(circle, ${colorStops})`;
    }
    
    sectionElement.style.background = gradientStyle;
    console.log('应用渐变背景:', gradientStyle);
  } else {
    // 如果没有渐变背景设置，应用透明背景
    sectionElement.style.background = 'transparent';
    console.log('应用透明背景');
  }
  
  closeGradientEditor();
}

// 关闭渐变编辑器
function closeGradientEditor() {
  hideGradientEditor();
}

// 解析CSS渐变字符串
function parseGradientFromCSS(gradientString) {
  console.log('解析渐变字符串:', gradientString);
  
  // 移除多余的空格和换行
  const cleanString = gradientString.replace(/\s+/g, ' ').trim();
  
  // 检查是否是线性渐变
  if (cleanString.includes('linear-gradient')) {
    const match = cleanString.match(/linear-gradient\(([^)]+)\)/);
    if (match) {
      const content = match[1];
      const parts = content.split(',');
      
      // 提取方向
      let direction = 'to bottom';
      let colors = [];
      let stops = [];
      
      parts.forEach((part, index) => {
        const trimmedPart = part.trim();
        
        if (index === 0) {
          // 第一个部分可能是方向
          if (trimmedPart.includes('to ')) {
            direction = trimmedPart;
          } else {
            // 如果没有方向，第一个就是颜色
            const colorMatch = trimmedPart.match(/(#[0-9a-fA-F]{3,6}|rgb\([^)]+\)|rgba\([^)]+\))/);
            if (colorMatch) {
              colors.push(colorMatch[1]);
              stops.push(0);
            }
          }
        } else {
          // 解析颜色和位置
          const colorStopMatch = trimmedPart.match(/(#[0-9a-fA-F]{3,6}|rgb\([^)]+\)|rgba\([^)]+\))\s*(\d+%)?/);
          if (colorStopMatch) {
            colors.push(colorStopMatch[1]);
            const stop = colorStopMatch[2] ? parseInt(colorStopMatch[2]) : (index * 50);
            stops.push(stop);
          }
        }
      });
      
      // 如果没有提取到颜色，使用默认值
      if (colors.length === 0) {
        colors = ['#ffffff', '#eaf4fc'];
        stops = [0, 100];
      }
      
      return {
        enabled: true,
        type: 'linear',
        direction: direction,
        colors: colors,
        stops: stops
      };
    }
  }
  
  // 默认值
  return {
    enabled: true,
    type: 'linear',
    direction: 'to bottom',
    colors: ['#ffffff', '#eaf4fc'],
    stops: [0, 100]
  };
}

// 显示渐变编辑器在左侧面板
function showGradientEditor(sectionId) {
  console.log('showGradientEditor被调用:', sectionId);
  
  try {
    currentEditingSectionId = sectionId;
    const section = contentSections.find(s => s.id === sectionId);
    if (!section) {
      console.error('找不到section:', sectionId);
      return;
    }
    
    // 确保有渐变背景配置
    if (!section.gradientBackground) {
      section.gradientBackground = {
        enabled: true,
        type: 'linear',
        direction: 'to bottom',
        colors: ['#ffffff', '#eaf4fc'],
        stops: [0, 100]
      };
    }
    
    // 创建渐变编辑器HTML
    const editorHTML = `
      <div class="gradient-editor-panel">
        <div class="editor-header">
          <h3>渐变背景编辑器</h3>
          <button class="close-btn" onclick="hideGradientEditor()">×</button>
        </div>
        <div class="editor-content">
          <div class="gradient-controls">
            <div class="control-group">
              <label>🎨 渐变类型</label>
              <select id="gradientType" onchange="updateGradientPreview('${sectionId}')">
                <option value="linear" ${section.gradientBackground.type === 'linear' ? 'selected' : ''}>线性渐变</option>
                <option value="radial" ${section.gradientBackground.type === 'radial' ? 'selected' : ''}>径向渐变</option>
              </select>
            </div>
            
            <div class="control-group" id="directionGroup">
              <label>🧭 渐变方向</label>
              <select id="gradientDirection" onchange="updateGradientPreview('${sectionId}')">
                <option value="to bottom" ${section.gradientBackground.direction === 'to bottom' ? 'selected' : ''}>向下</option>
                <option value="to top" ${section.gradientBackground.direction === 'to top' ? 'selected' : ''}>向上</option>
                <option value="to right" ${section.gradientBackground.direction === 'to right' ? 'selected' : ''}>向右</option>
                <option value="to left" ${section.gradientBackground.direction === 'to left' ? 'selected' : ''}>向左</option>
                <option value="to bottom right" ${section.gradientBackground.direction === 'to bottom right' ? 'selected' : ''}>右下</option>
                <option value="to bottom left" ${section.gradientBackground.direction === 'to bottom left' ? 'selected' : ''}>左下</option>
                <option value="to top right" ${section.gradientBackground.direction === 'to top right' ? 'selected' : ''}>右上</option>
                <option value="to top left" ${section.gradientBackground.direction === 'to top left' ? 'selected' : ''}>左上</option>
              </select>
            </div>
            
            <div class="control-group">
              <label>🎯 颜色停止点</label>
              <div id="colorStopsContainer">
                ${generateColorStopsHTML(section.gradientBackground)}
              </div>
              <button onclick="addColorStop('${sectionId}')" class="add-color-btn">添加颜色</button>
            </div>
            
            <div class="control-group">
              <label>👁️ 实时预览</label>
              <div class="gradient-preview" id="gradientPreview"></div>
            </div>
          </div>
        </div>
        <div class="editor-footer">
          <button onclick="hideGradientEditor()" class="cancel-btn">关闭</button>
        </div>
      </div>
    `;
    
    // 找到左侧控制面板
    const controlPanel = document.querySelector('.control-panel');
    if (controlPanel) {
      // 清除现有的渐变编辑器
      const existingEditor = controlPanel.querySelector('.gradient-editor-panel');
      if (existingEditor) {
        existingEditor.remove();
      }
      
      // 添加到控制面板
      controlPanel.insertAdjacentHTML('beforeend', editorHTML);
      console.log('渐变编辑器已添加到左侧面板');
      
      // 更新预览
      updateGradientPreview(sectionId);
      console.log('渐变预览已更新');
    } else {
      console.error('找不到控制面板');
    }
  } catch (error) {
    console.error('showGradientEditor错误:', error);
    alert('渐变编辑器出错: ' + error.message);
  }
}

// 隐藏渐变编辑器
function hideGradientEditor() {
  const editor = document.querySelector('.gradient-editor-panel');
  if (editor) {
    editor.remove();
  }
}

// 强制修复图片层级
function forceFixImageLayers() {
  console.log('=== 强制修复图片层级 ===');
  
  // 获取所有浮动图片
  const images = document.querySelectorAll('.floating-image');
  console.log('找到浮动图片数量:', images.length);
  
  images.forEach((img, index) => {
    console.log(`图片 ${index + 1}:`, {
      id: img.id,
      currentZIndex: img.style.zIndex,
      computedZIndex: window.getComputedStyle(img).zIndex,
      className: img.className
    });
    
    // 强制设置层级
    img.style.zIndex = '10';
    console.log(`图片 ${index + 1} 强制设置后:`, {
      newZIndex: img.style.zIndex,
      newComputedZIndex: window.getComputedStyle(img).zIndex
    });
  });
  
  // 获取所有文字元素
  const textElements = document.querySelectorAll('.hero-title, .hero-subtitle, .content-title, .text');
  console.log('找到文字元素数量:', textElements.length);
  
  textElements.forEach((text, index) => {
    console.log(`文字元素 ${index + 1}:`, {
      tagName: text.tagName,
      className: text.className,
      currentZIndex: text.style.zIndex,
      computedZIndex: window.getComputedStyle(text).zIndex
    });
    
    // 强制设置层级
    text.style.zIndex = '50';
    console.log(`文字元素 ${index + 1} 强制设置后:`, {
      newZIndex: text.style.zIndex,
      newComputedZIndex: window.getComputedStyle(text).zIndex
    });
  });
}

























// 显示分区域间距控制面板
function showSectionSpacingControl(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 移除现有的控制面板
  const existingPanel = document.querySelector('.section-spacing-control');
  if (existingPanel) {
    existingPanel.remove();
  }
  
  // 创建控制面板HTML
  const panelHTML = `
    <div class="section-spacing-control" data-section-id="${sectionId}" style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 2px solid #4a8df8;
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      z-index: 10000;
      min-width: 400px;
      max-height: 80vh;
      overflow-y: auto;
    ">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <h3 style="margin: 0; color: #4a8df8;">区域间距控制 - ${section.title || '区域'}</h3>
        <button onclick="closeSectionSpacingControl()" style="
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
          color: #666;
        ">✕</button>
      </div>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; margin-bottom: 5px; color: #666;">区域高度(px)：</label>
        <input type="range" id="sectionHeight" min="200" max="800" value="400" onchange="updateSectionSpacing('${sectionId}')" style="width: 100%;">
        <span id="sectionHeightValue" style="color: #4a8df8; font-weight: bold;">400</span>
      </div>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; margin-bottom: 5px; color: #666;">区域上边距(px)：</label>
        <input type="range" id="sectionMarginTop" min="0" max="100" value="0" onchange="updateSectionSpacing('${sectionId}')" style="width: 100%;">
        <span id="sectionMarginTopValue" style="color: #4a8df8; font-weight: bold;">0</span>
      </div>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; margin-bottom: 5px; color: #666;">区域下边距(px)：</label>
        <input type="range" id="sectionMarginBottom" min="0" max="100" value="0" onchange="updateSectionSpacing('${sectionId}')" style="width: 100%;">
        <span id="sectionMarginBottomValue" style="color: #4a8df8; font-weight: bold;">0</span>
      </div>
      
      <div style="margin-bottom: 15px;">
        <label style="display: block; margin-bottom: 5px; color: #666;">区域内边距(px)：</label>
        <input type="range" id="sectionPadding" min="0" max="100" value="40" onchange="updateSectionSpacing('${sectionId}')" style="width: 100%;">
        <span id="sectionPaddingValue" style="color: #4a8df8; font-weight: bold;">40</span>
      </div>
      
      <div style="display: flex; gap: 10px; margin-top: 20px;">
        <button onclick="resetSectionSpacing('${sectionId}')" style="
          flex: 1;
          padding: 10px;
          background: linear-gradient(135deg, #17a2b8 0%, #138496 100%);
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        ">重置</button>
        <button onclick="autoAdjustSectionHeight('${sectionId}')" style="
          flex: 1;
          padding: 10px;
          background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        ">自动调整高度</button>

      </div>
    </div>
  `;
  
  document.body.insertAdjacentHTML('beforeend', panelHTML);
  
  // 初始化当前值
  initializeSectionSpacingValues(sectionId);
}



// 获取当前段落样式
function getCurrentParagraphStyle(section) {
  return {
    fontSize: section.contentFontSize || '16px',
    lineHeight: section.contentLineHeight || '1.5',
    letterSpacing: section.contentLetterSpacing || '0px',
    wordSpacing: section.contentWordSpacing || '0px',
    textIndent: section.contentTextIndent || '0px',
    marginTop: section.contentMarginTop || '0px',
    marginBottom: section.contentMarginBottom || '0px',
    fontWeight: section.contentFontWeight || 'normal',
    fontStyle: section.contentFontStyle || 'normal',
    textDecoration: section.contentTextDecoration || 'none',
    textTransform: section.contentTextTransform || 'none',
    // 新增的智能换行相关属性
    whiteSpace: section.contentWhiteSpace || 'pre-wrap',
    textAlign: section.contentAlign || 'left',
    wordBreak: section.contentWordBreak || 'break-word',
    };
}
// 实时更新段落样式（预览）
function updateParagraphStyleRealTime(sectionId, property, value) {
  // 更新显示值
  const valueElement = document.getElementById(`${property}Value-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = value;
  }
  
  // 实时应用样式到DOM元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const textElements = sectionElement.querySelectorAll('.text');
  textElements.forEach(element => {
    // 应用CSS样式
    element.style[property] = value;
    
    // 如果是字号变化，调用智能行高调整
    if (property === 'fontSize' && window.textLineBreakManager) {
      window.textLineBreakManager.adjustLineHeightByFontSize(element, value);
    }
    
    // 如果是换行相关属性，重新优化布局
    if (['whiteSpace', 'wordBreak', 'textAlign'].includes(property)) {
      if (window.textLineBreakManager) {
        setTimeout(() => {
          window.textLineBreakManager.optimizeTextLayout(element);
        }, 100);
      }
    }
  });
  
  console.log(`段落样式实时预览: ${property} = ${value}`);
}

// 更新段落样式（保存）
function updateParagraphStyle(sectionId, property, value) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 保存样式到section数据
  section[`content${property.charAt(0).toUpperCase() + property.slice(1)}`] = value;
  
  console.log(`段落样式保存: ${property} = ${value}`);
}

// 实时更新标题框宽度（预览）
function updateTitleBarWidthRealTime(sectionId, width) {
  console.log(`开始更新标题框宽度: sectionId=${sectionId}, width=${width}px`);
  
  // 更新显示值
  const valueElement = document.getElementById(`titleBarWidthValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = width + 'px';
    console.log('更新显示值成功');
  } else {
    console.log('未找到显示值元素');
  }
  
  // 实时应用宽度到DOM元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('未找到section元素');
    return;
  }
  
  console.log('找到section元素:', sectionElement);
  
  const titleElements = sectionElement.querySelectorAll('.section-title-bar, .content-title, .hero-title');
  console.log('找到标题元素数量:', titleElements.length);
  
  titleElements.forEach((element, index) => {
    console.log(`应用宽度到元素 ${index}:`, element.className);
    element.style.width = width + 'px';
    element.style.maxWidth = width + 'px';
    element.style.minWidth = width + 'px';
    
    // 强制应用样式
    element.style.setProperty('width', width + 'px', 'important');
    element.style.setProperty('max-width', width + 'px', 'important');
    element.style.setProperty('min-width', width + 'px', 'important');
  });
  
  console.log(`标题框宽度实时预览完成: ${width}px`);
}

// 更新标题框宽度（保存）
function updateTitleBarWidth(sectionId, width) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 保存宽度到section数据
  section.titleBarWidth = parseInt(width);
  
  console.log(`标题框宽度保存: ${width}px`);
}

// 更新布尔类型的段落样式
function updateParagraphStyleBoolean(sectionId, property, checked) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  section[`content${property.charAt(0).toUpperCase() + property.slice(1)}`] = checked;
  

  
  console.log(`段落样式布尔更新: ${property} = ${checked}`);
}

// 优化段落布局
function optimizeParagraphLayout(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const textElements = sectionElement.querySelectorAll('.text');
  textElements.forEach(element => {
    if (window.textLineBreakManager) {
      window.textLineBreakManager.optimizeTextLayout(element);
    }
  });
  
  console.log(`优化段落布局完成: ${sectionId}`);
  showNotification('段落布局已优化！', 'success');
}

// 添加智能断行
function addSmartLineBreaks(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const textElements = sectionElement.querySelectorAll('.text');
  textElements.forEach(element => {
    const text = element.textContent;
    if (text && text.length > 50) {
      // 在中文句号、感叹号、问号后添加换行
      const optimizedText = text
        .replace(/([。！？])\s*(?![。！？\s]*$)/g, '$1\n')
        .replace(/([，；])\s*(?=.{20,})/g, '$1\n'); // 在长句中的逗号、分号后换行
      
      if (optimizedText !== text) {
        element.innerHTML = optimizedText;
        console.log('应用智能断行');
      }
    }
  });
  
  showNotification('智能断行已应用！', 'success');
}

// 预览段落变化
function previewParagraphChanges(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const textElements = sectionElement.querySelectorAll('.text');
  
  // 创建预览信息
  let previewInfo = `区域 "${section.title || section.id}" 的段落样式预览：\n\n`;
  
  textElements.forEach((element, index) => {
    const computedStyle = window.getComputedStyle(element);
    previewInfo += `文本块 ${index + 1}:\n`;
    previewInfo += `- 字号: ${computedStyle.fontSize}\n`;
    previewInfo += `- 行间距: ${computedStyle.lineHeight}\n`;
    previewInfo += `- 字符数: ${element.textContent.trim().length}\n`;
    previewInfo += `- 容器宽度: ${element.offsetWidth}px\n`;
    previewInfo += `- 换行方式: ${computedStyle.whiteSpace}\n`;
    previewInfo += `- 断词处理: ${computedStyle.wordBreak}\n\n`;
  });
  
  console.log(previewInfo);
  alert(previewInfo);
}

// 显示通知
function showNotification(message, type = 'info') {
  // 创建通知元素
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
    color: white;
    padding: 12px 20px;
    border-radius: 6px;
    z-index: 10000;
    font-size: 14px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    animation: slideIn 0.3s ease;
  `;
  
  document.body.appendChild(notification);
  
  // 3秒后自动移除
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// 重置段落样式
function resetParagraphStyle(sectionId) {
  const defaultStyle = {
    fontSize: '16px',
    lineHeight: '1.5',
    letterSpacing: '0px',
    wordSpacing: '0px',
    textIndent: '0px',
    marginTop: '0px',
    marginBottom: '0px',
    fontWeight: 'normal',
    fontStyle: 'normal',
    textDecoration: 'none',
    textTransform: 'none'
  };
  
  // 重置所有样式
  Object.keys(defaultStyle).forEach(property => {
    updateParagraphStyle(sectionId, property, defaultStyle[property]);
  });
  
  // 重置输入控件
  Object.keys(defaultStyle).forEach(property => {
    const input = document.getElementById(property);
    if (input) {
      if (input.type === 'range') {
        input.value = parseInt(defaultStyle[property]);
      } else if (input.tagName === 'SELECT') {
        input.value = defaultStyle[property];
      }
    }
  });
}



// 初始化分区域间距控制值
function initializeSectionSpacingValues(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 获取当前值
  const computedStyle = getComputedStyle(sectionElement);
  // 优先使用section的sectionHeight属性，如果没有则使用CSS变量或默认值
  const currentHeight = section.sectionHeight || parseInt(computedStyle.getPropertyValue('--hero-height')) || 400;
  const currentMarginTop = parseInt(computedStyle.marginTop) || 0;
  const currentMarginBottom = parseInt(computedStyle.marginBottom) || 0;
  const currentPadding = parseInt(computedStyle.padding) || 40;
  
  // 更新控制面板的值
  const heightSlider = document.getElementById('sectionHeight');
  const heightValue = document.getElementById('sectionHeightValue');
  const marginTopSlider = document.getElementById('sectionMarginTop');
  const marginTopValue = document.getElementById('sectionMarginTopValue');
  const marginBottomSlider = document.getElementById('sectionMarginBottom');
  const marginBottomValue = document.getElementById('sectionMarginBottomValue');
  const paddingSlider = document.getElementById('sectionPadding');
  const paddingValue = document.getElementById('sectionPaddingValue');
  
  if (heightSlider && heightValue) {
    heightSlider.value = currentHeight;
    heightValue.textContent = currentHeight;
  }
  
  if (marginTopSlider && marginTopValue) {
    marginTopSlider.value = currentMarginTop;
    marginTopValue.textContent = currentMarginTop;
  }
  
  if (marginBottomSlider && marginBottomValue) {
    marginBottomSlider.value = currentMarginBottom;
    marginBottomValue.textContent = currentMarginBottom;
  }
  
  if (paddingSlider && paddingValue) {
    paddingSlider.value = currentPadding;
    paddingValue.textContent = currentPadding;
  }
}

// 更新分区域间距
function updateSectionSpacing(sectionId) {
  const heightSlider = document.getElementById('sectionHeight');
  const heightValue = document.getElementById('sectionHeightValue');
  const marginTopSlider = document.getElementById('sectionMarginTop');
  const marginTopValue = document.getElementById('sectionMarginTopValue');
  const marginBottomSlider = document.getElementById('sectionMarginBottom');
  const marginBottomValue = document.getElementById('sectionMarginBottomValue');
  const paddingSlider = document.getElementById('sectionPadding');
  const paddingValue = document.getElementById('sectionPaddingValue');
  
  if (heightSlider && heightValue) {
    const height = parseInt(heightSlider.value);
    heightValue.textContent = height;
    applySectionHeight(sectionId, height);
  }
  
  if (marginTopSlider && marginTopValue) {
    const marginTop = parseInt(marginTopSlider.value);
    marginTopValue.textContent = marginTop;
    applySectionMarginTop(sectionId, marginTop);
  }
  
  if (marginBottomSlider && marginBottomValue) {
    const marginBottom = parseInt(marginBottomSlider.value);
    marginBottomValue.textContent = marginBottom;
    applySectionMarginBottom(sectionId, marginBottom);
  }
  
  if (paddingSlider && paddingValue) {
    const padding = parseInt(paddingSlider.value);
    paddingValue.textContent = padding;
    applySectionPadding(sectionId, padding);
  }
}



// 应用分区域高度
function applySectionHeight(sectionId, height) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    sectionElement.style.setProperty('--hero-height', height + 'px');
    sectionElement.style.transition = 'all 0.3s ease';
  }
}

// 应用分区域上边距
function applySectionMarginTop(sectionId, marginTop) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    sectionElement.style.marginTop = marginTop + 'px';
    sectionElement.style.transition = 'all 0.3s ease';
  }
}

// 应用分区域下边距
function applySectionMarginBottom(sectionId, marginBottom) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    sectionElement.style.marginBottom = marginBottom + 'px';
    sectionElement.style.transition = 'all 0.3s ease';
  }
}

// 应用分区域内边距
function applySectionPadding(sectionId, padding) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    sectionElement.style.padding = padding + 'px';
    sectionElement.style.transition = 'all 0.3s ease';
  }
}



// 重置分区域间距
function resetSectionSpacing(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (sectionElement) {
    // 重置所有样式
    sectionElement.style.removeProperty('--hero-height');
    sectionElement.style.marginTop = '';
    sectionElement.style.marginBottom = '';
    sectionElement.style.padding = '';
    sectionElement.style.transition = 'all 0.3s ease';
  }
  
  // 重新初始化控制面板的值
  initializeSectionSpacingValues(sectionId);
}

// 自动调整分区域高度
function autoAdjustSectionHeight(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  // 临时移除固定高度以获取自然高度
  const originalHeight = sectionElement.style.getPropertyValue('--hero-height');
  sectionElement.style.setProperty('--hero-height', 'auto');
  
  // 获取内容的自然高度
  const contentHeight = sectionElement.scrollHeight;
  const padding = 80 + 40 + 40; // 上内边距 + 左右内边距 + 下内边距
  const naturalHeight = contentHeight + padding;
  
  // 设置一个合理的最小高度
  const minHeight = Math.max(naturalHeight, 300);
  
  // 恢复固定高度设置
  sectionElement.style.setProperty('--hero-height', minHeight + 'px');
  sectionElement.style.transition = 'all 0.3s ease';
  
  // 更新控制面板
  const heightSlider = document.getElementById('sectionHeight');
  const heightValue = document.getElementById('sectionHeightValue');
  if (heightSlider && heightValue) {
    heightSlider.value = minHeight;
    heightValue.textContent = minHeight;
  }
}



// 关闭分区域间距控制面板
function closeSectionSpacingControl() {
  const panel = document.querySelector('.section-spacing-control');
  if (panel) {
    panel.remove();
  }
}

// 创建内容图片元素
function createContentImageElement(imageData, sectionId, imageIndex) {
  const imageContainer = document.createElement('div');
  imageContainer.className = 'content-image-container';
  imageContainer.setAttribute('data-image-index', imageIndex);
  imageContainer.setAttribute('data-section-id', sectionId);
  
  // 设置图片容器的样式
  imageContainer.style.cssText = `
    position: relative;
    display: inline-block;
    margin: ${imageData.marginTop || '20px'} ${imageData.marginRight || '0px'} ${imageData.marginBottom || '20px'} ${imageData.marginLeft || '0px'};
    text-align: ${imageData.align || 'center'};
    width: ${imageData.width || 'auto'};
    max-width: 100%;
  `;
  
  // 创建图片元素
  const img = document.createElement('img');
  img.src = imageData.src;
  img.alt = imageData.alt || '内容图片';
  img.style.cssText = `
    width: ${imageData.width || 'auto'};
    height: ${imageData.height || 'auto'};
    max-width: 100%;
    object-fit: ${imageData.objectFit || 'contain'};
    border-radius: ${imageData.borderRadius || '0px'};
    box-shadow: ${imageData.boxShadow || 'none'};
  `;
  
  // 创建图片控制按钮
  const controls = document.createElement('div');
  controls.className = 'content-image-controls';
  controls.style.cssText = `
    position: absolute;
    top: -10px;
    right: -10px;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 50%;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: white;
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.3s;
    z-index: 10;
  `;
  controls.innerHTML = '⚙️';
  controls.title = '图片设置';
  
  // 添加悬停效果
  imageContainer.addEventListener('mouseenter', () => {
    controls.style.opacity = '1';
  });
  
  imageContainer.addEventListener('mouseleave', () => {
    controls.style.opacity = '0';
  });
  
  // 点击控制按钮显示图片设置面板
  controls.addEventListener('click', (e) => {
    e.stopPropagation();
    showContentImageSettings(sectionId, imageIndex);
  });
  
  imageContainer.appendChild(img);
  imageContainer.appendChild(controls);
  
  return imageContainer;
}

// 插入内容图片到合适位置
function insertContentImage(sectionElement, imageElement, position) {
  const textElements = sectionElement.querySelectorAll('.text, .hero-title, .hero-subtitle, .content-title, .section-title-bar');
  
  if (position === 'top') {
    // 插入到第一个文本元素之前
    if (textElements.length > 0) {
      textElements[0].parentNode.insertBefore(imageElement, textElements[0]);
    } else {
      sectionElement.insertBefore(imageElement, sectionElement.firstChild);
    }
  } else if (position === 'bottom') {
    // 插入到最后一个文本元素之后
    if (textElements.length > 0) {
      const lastTextElement = textElements[textElements.length - 1];
      lastTextElement.parentNode.insertBefore(imageElement, lastTextElement.nextSibling);
    } else {
      sectionElement.appendChild(imageElement);
    }
  } else if (position === 'middle') {
    // 插入到中间位置
    const middleIndex = Math.floor(textElements.length / 2);
    if (textElements.length > 0 && middleIndex < textElements.length) {
      textElements[middleIndex].parentNode.insertBefore(imageElement, textElements[middleIndex]);
    } else {
      sectionElement.appendChild(imageElement);
    }
  } else {
    // 默认插入到底部
    sectionElement.appendChild(imageElement);
  }
}

// 显示内容图片设置面板
function showContentImageSettings(sectionId, imageIndex) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.contentImages || !section.contentImages[imageIndex]) return;
  
  const imageData = section.contentImages[imageIndex];
  
  // 创建设置面板
  const settingsPanel = document.createElement('div');
  settingsPanel.className = 'content-image-settings-panel';
  settingsPanel.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    padding: 20px;
    border-radius: 10px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    z-index: 1000;
    min-width: 300px;
    max-width: 500px;
  `;
  
  settingsPanel.innerHTML = `
    <h3 style="margin: 0 0 20px 0; color: #333;">图片设置</h3>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">位置：</label>
      <select id="imagePosition" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
        <option value="top" ${imageData.position === 'top' ? 'selected' : ''}>顶部</option>
        <option value="middle" ${imageData.position === 'middle' ? 'selected' : ''}>中间</option>
        <option value="bottom" ${imageData.position === 'bottom' ? 'selected' : ''}>底部</option>
      </select>
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">对齐方式：</label>
      <select id="imageAlign" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
        <option value="left" ${imageData.align === 'left' ? 'selected' : ''}>左对齐</option>
        <option value="center" ${imageData.align === 'center' ? 'selected' : ''}>居中</option>
        <option value="right" ${imageData.align === 'right' ? 'selected' : ''}>右对齐</option>
      </select>
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">宽度：</label>
      <input type="text" id="imageWidth" value="${imageData.width || ''}" placeholder="例如: 300px, 50%" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">上边距：</label>
      <input type="text" id="imageMarginTop" value="${imageData.marginTop || '20px'}" placeholder="例如: 20px" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">下边距：</label>
      <input type="text" id="imageMarginBottom" value="${imageData.marginBottom || '20px'}" placeholder="例如: 20px" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">圆角：</label>
      <input type="text" id="imageBorderRadius" value="${imageData.borderRadius || '0px'}" placeholder="例如: 10px" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="display: flex; gap: 10px; margin-top: 20px;">
      <button onclick="applyContentImageSettings('${sectionId}', ${imageIndex})" style="flex: 1; padding: 10px; background: #4a8df8; color: white; border: none; border-radius: 5px; cursor: pointer;">应用</button>
      <button onclick="deleteContentImage('${sectionId}', ${imageIndex})" style="flex: 1; padding: 10px; background: #e53e3e; color: white; border: none; border-radius: 5px; cursor: pointer;">删除图片</button>
      <button onclick="closeContentImageSettings()" style="flex: 1; padding: 10px; background: #666; color: white; border: none; border-radius: 5px; cursor: pointer;">取消</button>
    </div>
  `;
  
  // 移除现有的设置面板
  const existingPanel = document.querySelector('.content-image-settings-panel');
  if (existingPanel) {
    existingPanel.remove();
  }
  
  document.body.appendChild(settingsPanel);
}

// 应用内容图片设置
function applyContentImageSettings(sectionId, imageIndex) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.contentImages || !section.contentImages[imageIndex]) return;
  
  const imageData = section.contentImages[imageIndex];
  
  // 获取设置值
  imageData.position = document.getElementById('imagePosition').value;
  imageData.align = document.getElementById('imageAlign').value;
  imageData.width = document.getElementById('imageWidth').value;
  imageData.marginTop = document.getElementById('imageMarginTop').value;
  imageData.marginBottom = document.getElementById('imageMarginBottom').value;
  imageData.borderRadius = document.getElementById('imageBorderRadius').value;
  
  // 重新渲染区域
  renderContent();
  
  // 关闭设置面板
  closeContentImageSettings();
}

// 删除内容图片
function deleteContentImage(sectionId, imageIndex) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section || !section.contentImages) return;
  
  section.contentImages.splice(imageIndex, 1);
  
  // 重新渲染区域
  renderContent();
  
  // 关闭设置面板
  closeContentImageSettings();
}

// 关闭内容图片设置面板
function closeContentImageSettings() {
  const panel = document.querySelector('.content-image-settings-panel');
  if (panel) {
    panel.remove();
  }
}

// 添加内容图片到区域
function addContentImage(sectionId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.style.display = 'none';
  
  input.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        const section = contentSections.find(s => s.id === sectionId);
        if (!section) return;
        
        // 初始化contentImages数组
        if (!section.contentImages) {
          section.contentImages = [];
        }
        
        // 添加新图片数据
        const newImageData = {
          src: e.target.result,
          alt: '内容图片',
          position: 'bottom', // 默认插入到底部
          align: 'center',
          width: 'auto',
          height: 'auto',
          marginTop: '20px',
          marginBottom: '20px',
          marginLeft: '0px',
          marginRight: '0px',
          borderRadius: '0px',
          boxShadow: 'none',
          objectFit: 'contain'
        };
        
        section.contentImages.push(newImageData);
        
        // 重新渲染区域
        renderContent();
      };
      reader.readAsDataURL(file);
    }
  });
  
  document.body.appendChild(input);
  input.click();
  document.body.removeChild(input);
}

// ========== 新的全局图片管理系统 ==========

// 添加全局图片
function addGlobalImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true; // 支持多选
  input.style.display = 'none';

  input.addEventListener('change', function(e) {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      console.log('开始处理多张图片，文件数量:', files.length);
      
      // 获取当前时间戳和基础order值
      const baseTimestamp = Date.now();
      const baseOrder = globalImages.length;
      
      files.forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function(e) {
          // 创建临时图片获取原始尺寸
          const tempImg = new Image();
          tempImg.onload = function() {
            const newImageData = {
              // 使用基础时间戳加上索引，确保唯一性
              id: 'global-image-' + (baseTimestamp + index) + '-' + index,
              src: e.target.result,
              alt: '全局图片',
              x: 100 + (index * 50), // 默认位置，每张图片错开一点
              y: 100 + (index * 50), // 默认垂直位置，每张图片错开一点
              width: 300,
              height: 'auto',
              align: 'center',
              borderRadius: '0px',
              boxShadow: 'none',
              objectFit: 'contain',
              zIndex: 1000 + index, // 递增z-index
              isVisible: true,
              isDraggable: true,
              isResizable: true,
              // 新增属性
              isBackgroundImage: false, // 是否作为H5垫图
              isAtBottom: false, // 是否置于H5底（保持原尺寸）
              isFullWidth: false, // 是否左右顶满H5
              verticalAlign: null, // 不再使用垂直对齐方式，改为拖拽定位
              verticalAlignment: null, // 垂直对齐方式：top, center, bottom
              // 使用基础order值加上索引
              order: baseOrder + index,
              originalName: file.name, // 保存原始文件名
              bottomLayerLevel: 0, // 底部层级：0=最底层，1=次底层，2=第三底层等
              // 不等比例缩放属性
              scaleX: 1, // X轴缩放比例
              scaleY: 1, // Y轴缩放比例
              maintainAspectRatio: true, // 是否保持宽高比
              originalWidth: tempImg.naturalWidth, // 原始宽度
              originalHeight: tempImg.naturalHeight // 原始高度
            };
          
          globalImages.push(newImageData);
          console.log(`添加图片到数组: ${file.name}, 当前数组长度: ${globalImages.length}`);
          
          createGlobalImageElement(newImageData);
          
          // 添加到全局层级管理器
          globalLayerManager.addLayer({
            id: newImageData.id,
            name: `全局图片 - ${file.name}`,
            type: 'global-image',
            visible: true
          });
          
          // 自动选中新图片：浮动工具条 + 右侧属性面板
          if (typeof window.quickSelect === 'function') {
            setTimeout(function () { window.quickSelect('global', newImageData.id); }, 50);
          } else {
            showGlobalImageSettings(newImageData.id);
          }
          
          // 更新图片列表显示
          const imageOrderList = document.getElementById('imageOrderList');
          if (imageOrderList) {
            imageOrderList.innerHTML = generateImageOrderList(newImageData.id);
            console.log(`已更新图片列表，当前图片数量: ${globalImages.length}`);
          }
          
          // 如果设置面板已打开，确保列表正确显示
          const imageSettingsSection = document.getElementById('imageSettingsSection');
          if (imageSettingsSection && imageSettingsSection.style.display !== 'none') {
            // 延迟更新，确保DOM已更新
            setTimeout(() => {
              const updatedImageOrderList = document.getElementById('imageOrderList');
              if (updatedImageOrderList) {
                updatedImageOrderList.innerHTML = generateImageOrderList(newImageData.id);
              }
            }, 100);
          }
          
          console.log(`已添加图片: ${file.name}`);
          
          // 显示单张图片上传提示
          if (files.length === 1) {
            showSingleImageUploadMessage(file.name);
          }
        };
        tempImg.src = e.target.result;
      };
      reader.readAsDataURL(file);
      });
      
      // 显示上传成功提示
      if (files.length > 1) {
        showUploadSuccessMessage(files.length);
      }
    }
  });
  
  document.body.appendChild(input);
  input.click();
  document.body.removeChild(input);
}

// 显示上传成功提示
function showUploadSuccessMessage(imageCount) {
  // 移除现有的提示
  const existingMessage = document.querySelector('.upload-success-message');
  if (existingMessage) {
    existingMessage.remove();
  }
  
  // 创建成功提示
  const message = document.createElement('div');
  message.className = 'upload-success-message';
  message.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(135deg, #28a745, #20c997);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    z-index: 10001;
    box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
    animation: slideDown 0.3s ease;
  `;
  
  message.innerHTML = `✅ 成功上传 ${imageCount} 张图片<br><small>图片设置面板已在左侧打开</small>`;
  
  // 添加动画样式
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateX(-50%) translateY(-20px);
      }
      to {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(message);
  
  // 3秒后自动移除
  setTimeout(() => {
    if (message.parentNode) {
      message.style.animation = 'slideUp 0.3s ease';
      style.textContent += `
        @keyframes slideUp {
          from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
          to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
          }
        }
      `;
      setTimeout(() => {
        if (message.parentNode) {
          message.remove();
        }
        if (style.parentNode) {
          style.remove();
        }
      }, 300);
    }
  }, 3000);
}

// 创建全局图片元素
function createGlobalImageElement(imageData) {
  const imageContainer = document.createElement('div');
  imageContainer.id = imageData.id;
  imageContainer.className = 'global-image-container';
  imageContainer.setAttribute('data-image-id', imageData.id);
  
  // 设置容器样式，考虑置于H5底模式
  if (imageData.isAtBottom) {
    // 置于H5底模式：设置为最底层，保持原始位置
    imageContainer.style.cssText = `
      position: absolute;
      left: ${imageData.x}px;
      top: ${imageData.y !== null ? imageData.y : 100}px;
      width: ${imageData.width}px;
      z-index: -1;
      cursor: move;
      user-select: none;
    `;
  } else {
    // 普通模式
    imageContainer.style.cssText = `
      position: absolute;
      left: ${imageData.x}px;
      width: ${imageData.width}px;
      z-index: ${imageData.zIndex};
      cursor: move;
      user-select: none;
    `;
    
    // 设置基本样式，允许自由拖拽
    imageContainer.style.position = 'absolute';
    imageContainer.style.top = (imageData.y !== null ? imageData.y : 100) + 'px';
    imageContainer.style.left = imageData.x + 'px';
  }
  
  // 创建图片元素
  const img = document.createElement('img');
  img.src = imageData.src;
  img.alt = imageData.alt;
  img.style.cssText = `
    width: 100%;
    height: ${imageData.height === 'auto' ? 'auto' : imageData.height + 'px'};
    object-fit: ${imageData.objectFit};
    border-radius: ${imageData.borderRadius};
    box-shadow: ${imageData.boxShadow};
    display: block;
  `;
  
  // 为默认背景图片添加点击替换功能
  if (imageData.id === 'default-top-background' || imageData.id === 'default-bottom-background') {
    // 点击只选中图片；替换通过浮动工具条里的“换图”完成
    img.title = '点击选中，可在上方工具条里换图';
  }
  
  // 创建控制面板
  const controlsPanel = document.createElement('div');
  controlsPanel.className = 'global-image-controls';
  controlsPanel.style.cssText = `
    position: absolute;
    top: -40px;
    right: 0;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 8px;
    padding: 5px;
    display: flex;
    gap: 5px;
    opacity: 0;
    transition: opacity 0.3s;
    z-index: ${imageData.zIndex + 1000};
  `;
  
  controlsPanel.innerHTML = `
    <button onclick="editGlobalImage('${imageData.id}')" title="编辑图片" style="background: #4a8df8; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">✏️</button>
    <button onclick="showGlobalImageSettings('${imageData.id}')" title="图片设置" style="background: #ffc107; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">⚙️</button>
    <button onclick="quickAlignImage('${imageData.id}')" title="快速对齐" style="background: #17a2b8; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">📐</button>
    <button onclick="deleteGlobalImage('${imageData.id}')" title="删除图片" style="background: #e53e3e; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">🗑️</button>
    <button onclick="toggleGlobalImageVisibility('${imageData.id}')" title="显示/隐藏" style="background: #666; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">👁️</button>
    <button onclick="snapImageToSection('${imageData.id}')" title="吸附到区域" style="background: #28a745; color: white; border: none; border-radius: 4px; padding: 4px 8px; cursor: pointer; font-size: 12px;">🎯</button>
  `;
  
  // 添加悬停效果
  imageContainer.addEventListener('mouseenter', () => {
    controlsPanel.style.opacity = '1';
  });
  
  imageContainer.addEventListener('mouseleave', () => {
    controlsPanel.style.opacity = '0';
  });
  
  // 添加拖拽功能
  if (imageData.isDraggable) {
    makeGlobalImageDraggable(imageContainer, imageData);
  }
  
  // 添加调整大小功能
  if (imageData.isResizable) {
    makeGlobalImageResizable(imageContainer, imageData);
  }
  
  // 添加顺序指示器
  const orderIndicator = document.createElement('div');
  orderIndicator.className = 'image-order-indicator';
  orderIndicator.textContent = `#${imageData.order + 1}`;
  
  imageContainer.appendChild(img);
  imageContainer.appendChild(controlsPanel);
  imageContainer.appendChild(orderIndicator);
  
  // 添加到画布
  const canvas = document.getElementById('canvas');
  if (canvas) {
    canvas.appendChild(imageContainer);
  }
  
  // 如果是底部图片，应用底部定位
  if (imageData.verticalAlignment === 'bottom') {
    // 延迟应用底部定位，确保DOM已渲染
    setTimeout(() => {
      applyBottomPosition(imageData.id);
    }, 100);
  }
  

}

// 应用底部图片定位
function applyBottomPosition(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData || imageData.verticalAlignment !== 'bottom') return;
  
  const imageContainer = document.getElementById(imageId);
  if (!imageContainer) return;
  
  // 获取画布高度
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  
  const canvasHeight = canvas.scrollHeight;
  const imageHeight = imageContainer.offsetHeight;
  
  // 计算底部位置
  const bottomPosition = Math.max(0, canvasHeight - imageHeight);
  
  // 设置图片位置和样式
  imageContainer.style.cssText = `
    position: absolute !important;
    top: ${bottomPosition}px !important;
    left: 0px !important;
    width: 100% !important;
    height: auto !important;
    z-index: -1 !important;
    cursor: move;
  `;
  
  // 确保图片全宽显示
  const img = imageContainer.querySelector('img');
  if (img) {
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.objectFit = 'cover';
  }
  
  // 更新图片数据
  imageData.y = bottomPosition;
  imageData.x = 0;
  
  console.log(`底部图片已定位: ${imageData.originalName || imageId}, 画布高度: ${canvasHeight}px, 图片高度: ${imageHeight}px, 底部位置: ${bottomPosition}px`);
}

// 使全局图片可拖拽
function makeGlobalImageDraggable(container, imageData) {
  let isDragging = false;
  let startX, startY, startLeft, startTop;
  
  container.addEventListener('mousedown', function(e) {
    if (e.target.tagName === 'BUTTON') return; // 不拖拽按钮
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startLeft = parseInt(container.style.left);
    startTop = parseInt(container.style.top);
    
    container.style.cursor = 'grabbing';
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    
    const deltaX = (e.clientX - startX) / __cz();
    const deltaY = (e.clientY - startY) / __cz();
    
    container.style.left = (startLeft + deltaX) + 'px';
    container.style.top = (startTop + deltaY) + 'px';
    
    // 更新图片数据
    imageData.x = startLeft + deltaX;
    imageData.y = startTop + deltaY;
  });
  
  document.addEventListener('mouseup', function() {
    if (isDragging) {
      isDragging = false;
      container.style.cursor = 'move';
    }
  });
}

// 使全局图片可调整大小
function makeGlobalImageResizable(container, imageData) {
  const resizeHandle = document.createElement('div');
  resizeHandle.className = 'resize-handle';
  resizeHandle.style.cssText = `
    position: absolute;
    bottom: -5px;
    right: -5px;
    width: 10px;
    height: 10px;
    background: #4a8df8;
    border-radius: 50%;
    cursor: se-resize;
    opacity: 0;
    transition: opacity 0.3s;
  `;
  
  container.addEventListener('mouseenter', () => {
    resizeHandle.style.opacity = '1';
  });
  
  container.addEventListener('mouseleave', () => {
    resizeHandle.style.opacity = '0';
  });
  
  // 调整大小功能
  let isResizing = false;
  let startWidth, startX;
  let resizeTimeout = null;
  
  resizeHandle.addEventListener('mousedown', function(e) {
    isResizing = true;
    startX = e.clientX;
    startWidth = parseInt(container.style.width);
    
    // 禁用过渡动画
    container.style.transition = 'none';
    
    e.stopPropagation();
  });
  
  document.addEventListener('mousemove', function(e) {
    if (!isResizing) return;
    
    const deltaX = (e.clientX - startX) / __cz();
    const newWidth = Math.max(50, startWidth + deltaX);
    
    // 直接更新宽度，不使用transition
    container.style.width = newWidth + 'px';
    
    // 更新图片数据
    imageData.width = newWidth;
    
    // 使用防抖技术延迟碰撞检测

  });
  
  document.addEventListener('mouseup', function() {
    if (isResizing) {
      isResizing = false;
      
      // 恢复过渡动画
      container.style.transition = 'all 0.3s ease';
      
      // 清除防抖定时器
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
        resizeTimeout = null;
      }
      

    }
  });
  
  container.appendChild(resizeHandle);
}

// 编辑全局图片
function editGlobalImage(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 创建编辑面板
  const editPanel = document.createElement('div');
  editPanel.className = 'global-image-edit-panel';
  editPanel.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: white;
    padding: 20px;
    border-radius: 10px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    z-index: 2000;
    min-width: 400px;
    max-width: 600px;
  `;
  
  editPanel.innerHTML = `
    <h3 style="margin: 0 0 20px 0; color: #333;">编辑全局图片 ${imageData.originalName ? `- ${imageData.originalName}` : ''}</h3>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">宽度：</label>
      <input type="number" id="editWidth" value="${imageData.width}" min="50" max="1000" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">圆角：</label>
      <input type="text" id="editBorderRadius" value="${imageData.borderRadius}" placeholder="例如: 10px" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">阴影：</label>
      <input type="text" id="editBoxShadow" value="${imageData.boxShadow}" placeholder="例如: 0 4px 12px rgba(0,0,0,0.1)" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
    </div>
    
    <div style="margin-bottom: 15px;">
      <label style="display: block; margin-bottom: 5px; color: #666;">对象适配：</label>
      <select id="editObjectFit" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 5px;">
        <option value="contain" ${imageData.objectFit === 'contain' ? 'selected' : ''}>包含</option>
        <option value="cover" ${imageData.objectFit === 'cover' ? 'selected' : ''}>覆盖</option>
        <option value="fill" ${imageData.objectFit === 'fill' ? 'selected' : ''}>填充</option>
        <option value="scale-down" ${imageData.objectFit === 'scale-down' ? 'selected' : ''}>缩小</option>
      </select>
    </div>
    
    <div style="display: flex; gap: 10px; margin-top: 20px;">
      <button onclick="applyGlobalImageEdit('${imageId}')" style="flex: 1; padding: 10px; background: #4a8df8; color: white; border: none; border-radius: 5px; cursor: pointer;">应用</button>
      <button onclick="closeGlobalImageEdit()" style="flex: 1; padding: 10px; background: #666; color: white; border: none; border-radius: 5px; cursor: pointer;">取消</button>
    </div>
  `;
  
  // 移除现有的编辑面板
  const existingPanel = document.querySelector('.global-image-edit-panel');
  if (existingPanel) {
    existingPanel.remove();
  }
  
  document.body.appendChild(editPanel);
}

// 应用全局图片编辑
function applyGlobalImageEdit(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 获取编辑值
  imageData.width = parseInt(document.getElementById('editWidth').value);
  imageData.borderRadius = document.getElementById('editBorderRadius').value;
  imageData.boxShadow = document.getElementById('editBoxShadow').value;
  imageData.objectFit = document.getElementById('editObjectFit').value;
  
  // 更新DOM元素
  const container = document.getElementById(imageId);
  if (container) {
    container.style.width = imageData.width + 'px';
    const img = container.querySelector('img');
    if (img) {
      img.style.borderRadius = imageData.borderRadius;
      img.style.boxShadow = imageData.boxShadow;
      img.style.objectFit = imageData.objectFit;
    }
  }
  
  // 关闭编辑面板
  closeGlobalImageEdit();
}

// 关闭全局图片编辑面板
function closeGlobalImageEdit() {
  const panel = document.querySelector('.global-image-edit-panel');
  if (panel) {
    panel.remove();
  }
}

// 删除全局图片
function deleteGlobalImage(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 从数组中移除
  globalImages = globalImages.filter(img => img.id !== imageId);
  
  // 从DOM中移除
  const container = document.getElementById(imageId);
  if (container) {
    container.remove();
  }
  
  // 从层级管理器中移除
  globalLayerManager.removeLayer(imageId);
  

}

// 切换全局图片可见性
function toggleGlobalImageVisibility(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  imageData.isVisible = !imageData.isVisible;
  
  const container = document.getElementById(imageId);
  if (container) {
    container.style.display = imageData.isVisible ? 'block' : 'none';
  }
}

// 渲染所有全局图片
function renderGlobalImages() {
  console.log('renderGlobalImages 被调用，当前图片数量:', globalImages.length);
  
  // 检查是否有背景图片模式的图片
  const hasBackgroundImages = globalImages.some(img => img.isBackgroundImage);
  
  // 清除现有的全局图片
  const existingImages = document.querySelectorAll('.global-image-container');
  console.log('清除现有图片元素数量:', existingImages.length);
  existingImages.forEach(img => img.remove());
  
  // 按顺序重新创建所有全局图片
  const sortedImages = globalImages
    .filter(imageData => imageData.isVisible)
    .sort((a, b) => a.order - b.order);
  
  console.log('重新创建图片数量:', sortedImages.length);
  sortedImages.forEach(imageData => {
    createGlobalImageElement(imageData);
  });
  

  

}

// 在初始化时调用
function initializeGlobalImages() {
  // 添加默认的顶部背景图片
  const defaultBackgroundImage = {
    id: 'default-top-background',
    src: '顶部背景.png', // 默认图片路径
    alt: '顶部背景',
    x: 0, // 置于画布顶部
    y: 0, // 置于画布顶部
    width: '100%', // 左右顶满H5
    height: 'auto',
    align: 'center',
    borderRadius: '0px',
    boxShadow: 'none',
    objectFit: 'cover', // 全宽显示
    zIndex: 1, // 置于H5底（最底层显示）
    isVisible: true,
    isDraggable: false, // 默认图片不可拖拽
    isResizable: false, // 默认图片不可调整大小
    isBackgroundImage: false, // 不作为H5垫图
    isAtBottom: true, // 置于H5底（最底层显示）
    isFullWidth: true, // 左右顶满H5
    verticalAlign: 'top', // 置于画布的顶部
    verticalAlignment: 'top', // 垂直对齐方式：top
    order: 0, // 最底层
    originalName: '顶部背景.png',
    bottomLayerLevel: 0, // 最底层
    scaleX: 1,
    scaleY: 1,
    maintainAspectRatio: false, // 全宽显示时不保持宽高比
    originalWidth: 1125, // 假设原始宽度
    originalHeight: 400 // 假设原始高度
  };
  
  // 添加默认的底部背景图片
  const defaultBottomBackgroundImage = {
    id: 'default-bottom-background',
    src: '底部背景.png', // 默认图片路径
    alt: '底部背景',
    x: 0, // 置于画布底部
    y: 0, // 置于画布底部
    width: '100%', // 左右顶满H5
    height: 'auto',
    align: 'center',
    borderRadius: '0px',
    boxShadow: 'none',
    objectFit: 'cover', // 全宽显示
    zIndex: 1, // 置于H5底（最底层显示）
    isVisible: true,
    isDraggable: false, // 默认图片不可拖拽
    isResizable: false, // 默认图片不可调整大小
    isBackgroundImage: false, // 不作为H5垫图
    isAtBottom: true, // 置于H5底（最底层显示）
    isFullWidth: true, // 左右顶满H5
    verticalAlign: 'bottom', // 置于画布的底部
    verticalAlignment: 'bottom', // 垂直对齐方式：bottom
    order: 0, // 最底层
    originalName: '底部背景.png',
    bottomLayerLevel: 0, // 最底层
    scaleX: 1,
    scaleY: 1,
    maintainAspectRatio: false, // 全宽显示时不保持宽高比
    originalWidth: 1125, // 假设原始宽度
    originalHeight: 400 // 假设原始高度
  };
  
  // 检查是否已经存在默认背景图片
  const existingDefaultImage = globalImages.find(img => img.id === 'default-top-background');
  if (!existingDefaultImage) {
    globalImages.push(defaultBackgroundImage);
    console.log('已添加默认顶部背景图片');
  }
  
  // 检查是否已经存在默认底部背景图片
  const existingBottomImage = globalImages.find(img => img.id === 'default-bottom-background');
  if (!existingBottomImage) {
    globalImages.push(defaultBottomBackgroundImage);
    console.log('已添加默认底部背景图片');
  }
  
  renderGlobalImages();
  
  // 自动显示图片设置面板
  setTimeout(() => {
    const defaultImage = globalImages.find(img => img.id === 'default-top-background');
    if (defaultImage) {
      showGlobalImageSettings('default-top-background');
      console.log('已自动显示默认顶部背景图片设置面板');
    }
    
    const defaultBottomImage = globalImages.find(img => img.id === 'default-bottom-background');
    if (defaultBottomImage) {
      showGlobalImageSettings('default-bottom-background');
      console.log('已自动显示默认底部背景图片设置面板');
    }
  }, 500); // 延迟500ms确保DOM已渲染完成
}

// 替换默认背景图片
function replaceDefaultBackgroundImage(imageId = 'default-top-background') {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = false;
  
  input.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      // 找到对应的默认背景图片
      const defaultImage = globalImages.find(img => img.id === imageId);
      if (!defaultImage) {
        console.error('找不到默认背景图片:', imageId);
        return;
      }
      
      // 更新图片源，保持所有其他参数不变
      defaultImage.src = e.target.result;
      defaultImage.originalName = file.name;
      
      // 重新渲染图片
      const existingContainer = document.getElementById(imageId);
      if (existingContainer) {
        existingContainer.remove();
      }
      
      createGlobalImageElement(defaultImage);
      
      // 强制重新应用所有设置
      setTimeout(() => {
        // 重新应用置于H5底设置
        if (defaultImage.isAtBottom) {
          const container = document.getElementById(imageId);
          if (container) {
            container.style.zIndex = '-1';
            container.style.position = 'absolute';
            container.style.left = '0px';
            container.style.top = '0px';
            container.style.width = '100%';
          }
        }
        
        // 重新应用全宽显示设置
        if (defaultImage.isFullWidth) {
          const container = document.getElementById(imageId);
          if (container) {
            container.style.width = '100%';
            const img = container.querySelector('img');
            if (img) {
              img.style.width = '100%';
              img.style.objectFit = 'cover';
            }
          }
        }
        
        // 如果是底部图片，重新应用底部定位
        if (defaultImage.verticalAlignment === 'bottom') {
          applyBottomPosition(imageId);
        }
        
        // 重新显示设置面板
        showGlobalImageSettings(imageId);
        
        console.log('默认背景图片已替换为:', file.name, '，并强制应用所有参数');
      }, 100);
    };
    reader.readAsDataURL(file);
  });
  
  document.body.appendChild(input);
  input.click();
  document.body.removeChild(input);
}

// 优化拖拽功能，添加碰撞检测
function makeGlobalImageDraggable(container, imageData) {
  let isDragging = false;
  let startX, startY, startLeft, startTop;
  let collisionDetectionTimeout = null;
  
  container.addEventListener('mousedown', function(e) {
    if (e.target.tagName === 'BUTTON') return; // 不拖拽按钮
    
    isDragging = true;
    startX = e.clientX;
    startY = e.clientY;
    startLeft = parseInt(container.style.left);
    startTop = parseInt(container.style.top);
    
    container.style.cursor = 'grabbing';
    container.style.zIndex = '9999'; // 拖拽时置顶
    container.style.transition = 'none'; // 拖拽时禁用过渡动画
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    
    const deltaX = (e.clientX - startX) / __cz();
    const deltaY = (e.clientY - startY) / __cz();
    
    const newLeft = startLeft + deltaX;
    const newTop = startTop + deltaY;
    
    // 直接更新位置，不使用transition
    container.style.left = newLeft + 'px';
    container.style.top = newTop + 'px';
    
    // 更新图片数据
    imageData.x = newLeft;
    imageData.y = newTop;
    // 拖拽时清除垂直对齐方式，因为用户选择了自定义位置
    imageData.verticalAlignment = null;
    

    

  });
  
  document.addEventListener('mouseup', function() {
    if (isDragging) {
      isDragging = false;
      container.style.cursor = 'move';
      container.style.zIndex = imageData.zIndex; // 恢复原始层级
      container.style.transition = 'all 0.3s ease'; // 恢复过渡动画
      
      // 清除防抖定时器
      if (collisionDetectionTimeout) {
        clearTimeout(collisionDetectionTimeout);
        collisionDetectionTimeout = null;
      }
      

    }
  });
}





// 吸附图片到最近的区域
function snapImageToSection(imageId) {
  const imageContainer = document.getElementById(imageId);
  const canvas = document.getElementById('canvas');
  if (!imageContainer || !canvas) return;
  
  const sections = canvas.querySelectorAll('.section');
  const imageRect = imageContainer.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  
  let closestSection = null;
  let minDistance = Infinity;
  
  sections.forEach(section => {
    const sectionRect = section.getBoundingClientRect();
    const sectionTop = sectionRect.top - canvasRect.top;
    const imageBottom = imageRect.bottom - canvasRect.top;
    
    // 计算图片底部到区域顶部的距离
    const distance = Math.abs(imageBottom - sectionTop);
    
    if (distance < minDistance) {
      minDistance = distance;
      closestSection = section;
    }
  });
  
  if (closestSection) {
    const sectionRect = closestSection.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    // 将图片放置在区域上方
    const newTop = sectionRect.top - canvasRect.top - imageRect.height - 20;
    const newLeft = sectionRect.left - canvasRect.left;
    
    imageContainer.style.top = newTop + 'px';
    imageContainer.style.left = newLeft + 'px';
    
    // 更新图片数据
    const imageData = globalImages.find(img => img.id === imageId);
    if (imageData) {
      imageData.x = newLeft;
      imageData.y = newTop;
      // 吸附到区域时清除垂直对齐方式，因为这是自定义位置
      imageData.verticalAlignment = null;
    }
    

  }
}


// 重置所有区域背景为透明
function resetAllSectionBackgrounds() {
  contentSections.forEach(section => {
    section.backgroundColor = 'transparent';
    applySectionStyles(section.id);
  });
  console.log('所有区域背景已重置为透明');
}

// 页面加载时重置所有区域背景为透明
document.addEventListener('DOMContentLoaded', function() {
  // 延迟执行，确保contentSections已经初始化
  setTimeout(() => {
    resetAllSectionBackgrounds();
  }, 100);
});

// 显示全局图片设置面板
function showGlobalImageSettings(imageId) {
  console.log('showGlobalImageSettings被调用，imageId:', imageId);
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) {
    console.error('找不到图片数据:', imageId);
    return;
  }
  
  console.log('找到图片数据:', imageData);
  
  console.log('显示图片设置面板，当前图片数量:', globalImages.length);
  console.log('所有图片:', globalImages);
  
  // 显示左侧图片设置区域
  const imageSettingsSection = document.getElementById('imageSettingsSection');
  const imageSettingsContent = document.getElementById('imageSettingsContent');
  
  if (imageSettingsSection && imageSettingsContent) {
    // 创建设置面板HTML
    const panelHTML = `
              <div class="image-settings-panel" style="padding: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <h4 style="margin: 0; color: #4a8df8; font-size: 13px;">${imageData.originalName ? imageData.originalName : '图片设置'}</h4>
          <button onclick="closeGlobalImageSettings()" style="
            background: none;
            border: none;
            font-size: 16px;
            cursor: pointer;
            color: #666;
            padding: 0;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
          ">✕</button>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 14px;">
            <input type="checkbox" id="isBackgroundImage" ${imageData.isBackgroundImage ? 'checked' : ''} onchange="toggleBackgroundImage('${imageId}', this.checked)">
            作为H5垫图（背景图片）
          </label>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 14px;">
            <input type="checkbox" id="isAtBottom" ${imageData.isAtBottom ? 'checked' : ''} onchange="toggleAtBottom('${imageId}', this.checked)">
            置于H5底（最底层显示）
          </label>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 14px;">
            <input type="checkbox" id="isFullWidth" ${imageData.isFullWidth ? 'checked' : ''} onchange="toggleFullWidth('${imageId}', this.checked)">
            左右顶满H5（全宽显示）
          </label>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">位置调整：</label>
          <div style="display: flex; gap: 5px; margin-bottom: 5px; flex-wrap: wrap;">
            <button onclick="snapImageToTop('${imageId}')" style="
              padding: 3px 6px;
              background: #17a2b8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">顶部</button>
            <button onclick="snapImageToCenter('${imageId}')" style="
              padding: 3px 6px;
              background: #17a2b8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">中心</button>
            <button onclick="snapImageToBottom('${imageId}')" style="
              padding: 3px 6px;
              background: #17a2b8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">底部</button>
          </div>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">底部层级：</label>
          <select id="bottomLayerLevel" onchange="setBottomLayerLevel('${imageId}', this.value)" style="
            width: 100%;
            padding: 3px;
            border: 1px solid #ddd;
            border-radius: 3px;
            font-size: 11px;
          ">
            <option value="0" ${imageData.bottomLayerLevel === 0 ? 'selected' : ''}>最底层</option>
            <option value="1" ${imageData.bottomLayerLevel === 1 ? 'selected' : ''}>次底层</option>
            <option value="2" ${imageData.bottomLayerLevel === 2 ? 'selected' : ''}>第三底层</option>
            <option value="3" ${imageData.bottomLayerLevel === 3 ? 'selected' : ''}>第四底层</option>
            <option value="4" ${imageData.bottomLayerLevel === 4 ? 'selected' : ''}>第五底层</option>
          </select>
          <small style="color: #999; font-size: 10px;">设置图片在底部的层级深度</small>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">图片顺序：</label>
          <div style="display: flex; gap: 5px; align-items: center;">
            <button onclick="moveImageOrder('${imageId}', -1)" style="
              padding: 3px 6px;
              background: #4a8df8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">↑</button>
            <span style="color: #4a8df8; font-weight: bold; font-size: 11px;">${imageData.order + 1}</span>
            <button onclick="moveImageOrder('${imageId}', 1)" style="
              padding: 3px 6px;
              background: #4a8df8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">↓</button>
          </div>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 14px;">缩放模式：</label>
          <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <input type="checkbox" id="maintainAspectRatio" ${imageData.maintainAspectRatio ? 'checked' : ''} 
                   onchange="toggleAspectRatio('${imageId}', this.checked)" style="margin-right: 8px;">
            <label for="maintainAspectRatio" style="color: #666; font-size: 14px; margin: 0;">保持宽高比（等比例缩放）</label>
          </div>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">缩放调整：</label>
          <div style="margin-bottom: 8px;">
            <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 3px;">
              <label style="color: #666; font-size: 11px; min-width: 30px;">X轴:</label>
              <input type="range" id="imageScaleXSlider" min="0.1" max="3" step="0.1" value="${imageData.scaleX || 1}" 
                     oninput="adjustImageScaleX('${imageId}', this.value)" style="flex: 1; min-width: 0;">
              <input type="number" id="imageScaleXInput" min="0.1" max="3" step="0.1" value="${imageData.scaleX || 1}" 
                     onchange="adjustImageScaleX('${imageId}', this.value)" style="width: 50px; padding: 2px 4px; border: 1px solid #ddd; border-radius: 3px; font-size: 11px;">
            </div>
            <span style="color: #666; font-size: 10px;">X轴缩放: ${imageData.scaleX || 1}</span>
          </div>
          
          <div id="scaleYContainer" style="${imageData.maintainAspectRatio ? 'display: none;' : ''}">
            <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 3px;">
              <label style="color: #666; font-size: 11px; min-width: 30px;">Y轴:</label>
              <input type="range" id="imageScaleYSlider" min="0.1" max="3" step="0.1" value="${imageData.scaleY || 1}" 
                     oninput="adjustImageScaleY('${imageId}', this.value)" style="flex: 1; min-width: 0;">
              <input type="number" id="imageScaleYInput" min="0.1" max="3" step="0.1" value="${imageData.scaleY || 1}" 
                     onchange="adjustImageScaleY('${imageId}', this.value)" style="width: 50px; padding: 2px 4px; border: 1px solid #ddd; border-radius: 3px; font-size: 11px;">
            </div>
            <span style="color: #666; font-size: 10px;">Y轴缩放: ${imageData.scaleY || 1}</span>
          </div>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">图片大小调整：</label>
          <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 3px;">
            <input type="range" id="imageWidthSlider" min="50" max="800" value="${imageData.width}" 
                   oninput="adjustImageWidth('${imageId}', this.value)" style="flex: 1; min-width: 0;">
            <input type="number" id="imageWidthInput" min="50" max="800" value="${imageData.width}" 
                   onchange="adjustImageWidth('${imageId}', this.value)" style="width: 60px; padding: 2px 4px; border: 1px solid #ddd; border-radius: 3px; font-size: 11px;">
          </div>
          <span style="color: #666; font-size: 10px;">宽度: ${imageData.width}px</span>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">水平位置调整：</label>
          <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 3px;">
            <input type="range" id="imageXSlider" min="0" max="800" value="${imageData.x}" 
                   oninput="adjustImageX('${imageId}', this.value)" style="flex: 1; min-width: 0;">
            <input type="number" id="imageXInput" min="0" max="800" value="${imageData.x}" 
                   onchange="adjustImageX('${imageId}', this.value)" style="width: 60px; padding: 2px 4px; border: 1px solid #ddd; border-radius: 3px; font-size: 11px;">
          </div>
          <span style="color: #666; font-size: 10px;">X位置: ${imageData.x}px</span>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">垂直位置调整：</label>
          <div style="display: flex; gap: 4px; align-items: center; margin-bottom: 3px;">
            <input type="range" id="imageYSlider" min="0" max="600" value="${imageData.y}" 
                   oninput="adjustImageY('${imageId}', this.value)" style="flex: 1; min-width: 0;">
            <input type="number" id="imageYInput" min="0" max="600" value="${imageData.y}" 
                   onchange="adjustImageY('${imageId}', this.value)" style="width: 60px; padding: 2px 4px; border: 1px solid #ddd; border-radius: 3px; font-size: 11px;">
          </div>
          <span style="color: #666; font-size: 10px;">Y位置: ${imageData.y}px</span>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">快速定位：</label>
          <div style="display: flex; gap: 5px; margin-bottom: 5px; flex-wrap: wrap;">
            <button onclick="centerImageHorizontally('${imageId}')" style="
              padding: 4px 8px;
              background: #17a2b8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">水平居中</button>
            <button onclick="centerImageVertically('${imageId}')" style="
              padding: 4px 8px;
              background: #17a2b8;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">垂直居中</button>
            <button onclick="centerImageBoth('${imageId}')" style="
              padding: 4px 8px;
              background: #28a745;
              color: white;
              border: none;
              border-radius: 3px;
              cursor: pointer;
              font-size: 10px;
            ">完全居中</button>
          </div>
        </div>
        
        <div class="setting-item">
          <label style="display: block; margin-bottom: 5px; color: #666; font-size: 12px;">图片列表：</label>
          <div id="imageOrderList" style="
            max-height: 120px;
            overflow-y: auto;
            border: 1px solid #ddd;
            border-radius: 3px;
            padding: 6px;
            font-size: 10px;
          ">
            ${generateImageOrderList(imageId)}
          </div>
        </div>
        
        <div style="margin-top: 10px;">
          <button onclick="applyGlobalImageSettings('${imageId}')" style="
            width: 100%;
            padding: 6px;
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 11px;
          ">应用设置</button>
        </div>
      </div>
    `;
    
    imageSettingsContent.innerHTML = panelHTML;
    imageSettingsSection.style.display = 'block';
    
    // 更新按钮事件
    updatePanelButtons(imageSettingsContent, imageId);
    
    // 添加提示信息
    console.log('图片设置面板已显示，请查看左侧控制面板中的"图片设置"区域');
    
    // 滚动到图片设置面板
    // 页面刚加载时自动选中图片不滚动，避免左侧面板一打开就跳到中间
    if (performance.now() > 3000 && imageSettingsSection.closest('.control-panel')) {
      imageSettingsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
}

// 从图片列表中选择图片
function selectImageFromList(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  console.log(`切换到图片: ${imageData.originalName || imageId}`);
  
  // 重新生成整个设置面板，确保所有内容都更新
  showGlobalImageSettings(imageId);
  
  // 更新图片列表的高亮状态
  const imageOrderList = document.getElementById('imageOrderList');
  if (imageOrderList) {
    imageOrderList.innerHTML = generateImageOrderList(imageId);
  }
  
  // 更新调整控制器的值
  setTimeout(() => {
    updateImageAdjustmentControls(imageId);
  }, 100);
}

// 设置底部层级
function setBottomLayerLevel(imageId, level) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  imageData.bottomLayerLevel = parseInt(level);
  
  // 如果图片当前在底部，立即应用新的层级
  if (imageData.verticalAlignment === 'bottom') {
    applyBottomLayerLevel(imageId);
  }
  
  console.log(`图片 ${imageData.originalName || imageId} 底部层级设置为: ${level}`);
}

// 应用底部层级
function applyBottomLayerLevel(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData || imageData.verticalAlignment !== 'bottom') return;
  
  const imageContainer = document.getElementById(imageId);
  if (!imageContainer) return;
  
  // 使用统一的画布高度获取函数
  const canvasHeight = getCanvasHeight();
  if (canvasHeight === 0) return;
  
  const imageHeight = imageContainer.offsetHeight;
  const baseBottomPosition = canvasHeight - imageHeight;
  
  // 根据层级调整位置，层级越高，位置越靠上
  const levelOffset = imageData.bottomLayerLevel * 20; // 每层级相差20px
  const finalBottomPosition = baseBottomPosition - levelOffset;
  
  // 设置图片位置
  imageContainer.style.setProperty('top', finalBottomPosition + 'px', 'important');
  
  console.log(`应用底部层级: ${imageData.bottomLayerLevel}, 画布高度: ${canvasHeight}px, 图片高度: ${imageHeight}px, 最终位置: ${finalBottomPosition}px`);
}

// 更新图片设置面板内容
function updateImageSettingsPanel(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const panel = document.querySelector('.global-image-settings-panel');
  if (!panel) return;
  
  // 更新标题
  const title = panel.querySelector('h3');
  if (title) {
    title.innerHTML = `图片设置 ${imageData.originalName ? `- ${imageData.originalName}` : ''}`;
  }
  
  // 更新复选框状态
  const backgroundCheckbox = document.getElementById('isBackgroundImage');
  if (backgroundCheckbox) {
    backgroundCheckbox.checked = imageData.isBackgroundImage;
  }
  
  const atBottomCheckbox = document.getElementById('isAtBottom');
  if (atBottomCheckbox) {
    atBottomCheckbox.checked = imageData.isAtBottom;
  }
  
  const fullWidthCheckbox = document.getElementById('isFullWidth');
  if (fullWidthCheckbox) {
    fullWidthCheckbox.checked = imageData.isFullWidth;
  }
  
  // 更新图片顺序显示
  const orderSpan = panel.querySelector('span[style*="color: #4a8df8; font-weight: bold;"]');
  if (orderSpan) {
    orderSpan.textContent = imageData.order + 1;
  }
  
  // 更新底部层级选择器
  const bottomLayerSelect = document.getElementById('bottomLayerLevel');
  if (bottomLayerSelect) {
    bottomLayerSelect.value = imageData.bottomLayerLevel || 0;
  }
  
  // 更新图片列表，高亮当前选中的图片
  const imageOrderList = document.getElementById('imageOrderList');
  if (imageOrderList) {
    imageOrderList.innerHTML = generateImageOrderList(imageId);
  }
  
  // 更新按钮的onclick事件
  updatePanelButtons(panel, imageId);
  
  console.log(`已切换到图片: ${imageData.originalName || imageId}`);
}

// 更新面板按钮的onclick事件
function updatePanelButtons(panel, imageId) {
  // 更新位置调整按钮
  const topButton = panel.querySelector('button[onclick*="snapImageToTop"]');
  if (topButton) {
    topButton.onclick = () => snapImageToTop(imageId);
  }
  
  const centerButton = panel.querySelector('button[onclick*="snapImageToCenter"]');
  if (centerButton) {
    centerButton.onclick = () => snapImageToCenter(imageId);
  }
  
  const bottomButton = panel.querySelector('button[onclick*="snapImageToBottom"]');
  if (bottomButton) {
    bottomButton.onclick = () => snapImageToBottom(imageId);
  }
  
  // 更新顺序调整按钮
  const upButton = panel.querySelector('button[onclick*="moveImageOrder"][onclick*="-1"]');
  if (upButton) {
    upButton.onclick = () => moveImageOrder(imageId, -1);
  }
  
  const downButton = panel.querySelector('button[onclick*="moveImageOrder"][onclick*="1"]');
  if (downButton) {
    downButton.onclick = () => moveImageOrder(imageId, 1);
  }
  
  // 更新应用设置按钮
  const applyButton = panel.querySelector('button[onclick*="applyGlobalImageSettings"]');
  if (applyButton) {
    applyButton.onclick = () => applyGlobalImageSettings(imageId);
  }
  
  // 更新复选框的onchange事件
  const backgroundCheckbox = document.getElementById('isBackgroundImage');
  if (backgroundCheckbox) {
    backgroundCheckbox.onchange = (e) => toggleBackgroundImage(imageId, e.target.checked);
  }
  
  const atBottomCheckbox = document.getElementById('isAtBottom');
  if (atBottomCheckbox) {
    atBottomCheckbox.onchange = (e) => toggleAtBottom(imageId, e.target.checked);
  }
  
  const fullWidthCheckbox = document.getElementById('isFullWidth');
  if (fullWidthCheckbox) {
    fullWidthCheckbox.onchange = (e) => toggleFullWidth(imageId, e.target.checked);
  }
  
  // 更新底部层级选择器的onchange事件
  const bottomLayerSelect = document.getElementById('bottomLayerLevel');
  if (bottomLayerSelect) {
    bottomLayerSelect.onchange = (e) => setBottomLayerLevel(imageId, e.target.value);
  }
}

// 生成图片顺序列表
function generateImageOrderList(currentImageId = null) {
  console.log('生成图片列表，当前图片数量:', globalImages.length);
  console.log('globalImages:', globalImages);
  
  if (globalImages.length === 0) {
    return '<div style="color: #999; text-align: center; padding: 20px;">暂无图片</div>';
  }
  
  const sortedImages = globalImages.sort((a, b) => a.order - b.order);
  console.log('排序后的图片:', sortedImages);
  
  return sortedImages
    .map((img, index) => {
      const isSelected = currentImageId === img.id;
      console.log(`生成图片项: ${img.originalName || img.id}, 选中状态: ${isSelected}`);
      return `
        <div onclick="selectImageFromList('${img.id}'); console.log('点击了图片: ${img.originalName || img.id}');" style="
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px;
          border-bottom: 1px solid #eee;
          cursor: pointer;
          transition: all 0.2s ease;
          background: ${isSelected ? '#e3f2fd' : 'transparent'};
          border-left: 3px solid ${isSelected ? '#4a8df8' : 'transparent'};
          ${index === sortedImages.length - 1 ? 'border-bottom: none;' : ''}
        " onmouseover="this.style.background='#f5f5f5'" onmouseout="this.style.background='${isSelected ? '#e3f2fd' : 'transparent'}'">
          <img src="${img.src}" alt="${img.alt}" style="
            width: 40px;
            height: 40px;
            object-fit: cover;
            border-radius: 4px;
          ">
          <span style="flex: 1; font-size: 14px; color: ${isSelected ? '#4a8df8' : '#333'}; font-weight: ${isSelected ? 'bold' : 'normal'};">
            ${img.originalName || `图片 ${index + 1}`}
          </span>
          <span style="
            color: #4a8df8;
            font-weight: bold;
            font-size: 14px;
          ">#${index + 1}</span>
          ${isSelected ? '<span style="color: #4a8df8; font-size: 14px;">✓</span>' : ''}
        </div>
      `;
    }).join('');
}

// 切换背景图片模式
function toggleBackgroundImage(imageId, isBackground) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (imageData) {
    imageData.isBackgroundImage = isBackground;
    
    // 如果设置为背景图片，取消其他模式
    if (isBackground) {
      imageData.isAtBottom = false;
      imageData.isFullWidth = false;
      imageData.zIndex = 0;
      // 应用背景图片设置
      applyAsBackgroundImage(imageData);
    } else {
      imageData.zIndex = 1000;
      // 如果不是背景图片模式，才更新图片元素
      updateGlobalImageElementWithoutVerticalPosition(imageData);
      
      // 如果取消背景图片模式，清除画布背景并显示图片
      const canvas = document.getElementById('canvas');
      if (canvas) {
        canvas.style.backgroundImage = 'none';
      }
      
      const imageContainer = document.getElementById(imageId);
      if (imageContainer) {
        imageContainer.style.visibility = 'visible';
        imageContainer.style.pointerEvents = 'auto';
      }
    }
    
    // 更新设置面板中的复选框状态
    const backgroundCheckbox = document.getElementById('isBackgroundImage');
    if (backgroundCheckbox) {
      backgroundCheckbox.checked = isBackground;
    }
    
    // 更新其他复选框状态
    const atBottomCheckbox = document.getElementById('isAtBottom');
    if (atBottomCheckbox) {
      atBottomCheckbox.checked = imageData.isAtBottom;
    }
    
    const fullWidthCheckbox = document.getElementById('isFullWidth');
    if (fullWidthCheckbox) {
      fullWidthCheckbox.checked = imageData.isFullWidth;
    }
  }
}

// 切换置于H5底模式
function toggleAtBottom(imageId, isAtBottom) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (imageData) {
    imageData.isAtBottom = isAtBottom;
    
    if (isAtBottom) {
      imageData.isBackgroundImage = false;
      // 移除互斥逻辑，允许与全宽模式同时使用
      // imageData.isFullWidth = false;
      imageData.verticalAlignment = null; // 不需要垂直对齐
      imageData.zIndex = -1; // 设置为最底层
      
      // 只调用 applyAtBottomPosition，不调用 updateGlobalImageElement
      applyAtBottomPosition(imageId);
    } else {
      imageData.verticalAlignment = null;
      imageData.zIndex = 1000; // 恢复正常层级
      updateGlobalImageElement(imageData);
    }
    
    // 更新设置面板中的复选框状态
    const atBottomCheckbox = document.getElementById('isAtBottom');
    if (atBottomCheckbox) {
      atBottomCheckbox.checked = isAtBottom;
    }
    
    // 更新其他复选框状态
    const backgroundCheckbox = document.getElementById('isBackgroundImage');
    if (backgroundCheckbox) {
      backgroundCheckbox.checked = imageData.isBackgroundImage;
    }
    
    const fullWidthCheckbox = document.getElementById('isFullWidth');
    if (fullWidthCheckbox) {
      fullWidthCheckbox.checked = imageData.isFullWidth;
    }
    
    console.log(`图片 ${imageData.originalName || imageId} 置于H5底模式: ${isAtBottom}`);
  }
}

// 应用置于H5底的位置
function applyAtBottomPosition(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData || !imageData.isAtBottom) return;
  
  const imageContainer = document.getElementById(imageId);
  if (!imageContainer) return;
  
  // 设置为整体底层，保持原始位置和尺寸
  imageContainer.style.cssText = `
    position: absolute !important;
    top: ${imageData.y !== null ? imageData.y : 100}px !important;
    left: ${imageData.x}px !important;
    width: ${imageData.width}px !important;
    height: auto !important;
    z-index: -1 !important;
    cursor: move;
  `;
  
  // 确保图片保持原始比例
  const img = imageContainer.querySelector('img');
  if (img) {
    img.style.width = '100%';
    img.style.height = 'auto';
    img.style.objectFit = 'contain';
  }
  
  console.log(`应用置于H5底层，保持原位置: ${imageData.x}px, ${imageData.y}px, 原尺寸: ${imageData.width}px`);
}

// 切换全宽显示模式
function toggleFullWidth(imageId, isFullWidth) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (imageData) {
    imageData.isFullWidth = isFullWidth;
    
    // 如果设置为全宽显示，取消其他模式
    if (isFullWidth) {
      imageData.isBackgroundImage = false;
      imageData.isAtBottom = false;
    }
    
    // 更新图片元素
    updateGlobalImageElement(imageData);
    
    // 更新设置面板中的复选框状态
    const fullWidthCheckbox = document.getElementById('isFullWidth');
    if (fullWidthCheckbox) {
      fullWidthCheckbox.checked = isFullWidth;
    }
    
    // 更新其他复选框状态
    const backgroundCheckbox = document.getElementById('isBackgroundImage');
    if (backgroundCheckbox) {
      backgroundCheckbox.checked = imageData.isBackgroundImage;
    }
    
    const atBottomCheckbox = document.getElementById('isAtBottom');
    if (atBottomCheckbox) {
      atBottomCheckbox.checked = imageData.isAtBottom;
    }
  }
}

// 吸附图片到顶部
function snapImageToTop(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 设置图片到顶部
    imageContainer.style.setProperty('top', '0px', 'important');
    imageContainer.style.setProperty('bottom', 'auto', 'important');
    imageContainer.style.setProperty('transform', 'none', 'important');
    imageContainer.style.setProperty('margin-top', '0px', 'important');
    imageContainer.style.setProperty('margin-bottom', '0px', 'important');
    
    // 更新图片数据
    imageData.y = 0;
    imageData.verticalAlignment = 'top';
    
    console.log('图片已吸附到顶部');
    
    // 更新设置面板中的图片列表
    const imageOrderList = document.getElementById('imageOrderList');
    if (imageOrderList) {
      imageOrderList.innerHTML = generateImageOrderList(imageId);
    }
  }
}

// 吸附图片到中心
function snapImageToCenter(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 设置图片到中心
    imageContainer.style.setProperty('top', '50%', 'important');
    imageContainer.style.setProperty('bottom', 'auto', 'important');
    imageContainer.style.setProperty('transform', 'translateY(-50%)', 'important');
    imageContainer.style.setProperty('margin-top', '0px', 'important');
    imageContainer.style.setProperty('margin-bottom', '0px', 'important');
    
    // 更新图片数据
    imageData.y = null; // 中心对齐不需要y坐标
    imageData.verticalAlignment = 'center';
    
    console.log('图片已吸附到中心');
    
    // 更新设置面板中的图片列表
    const imageOrderList = document.getElementById('imageOrderList');
    if (imageOrderList) {
      imageOrderList.innerHTML = generateImageOrderList(imageId);
    }
  }
}

// 吸附图片到底部
function snapImageToBottom(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 使用统一的画布高度获取函数
    const canvasHeight = getCanvasHeight();
    const imageHeight = imageContainer.offsetHeight;
    const bottomPosition = Math.max(0, canvasHeight - imageHeight);
    
    // 设置图片位置
    imageContainer.style.setProperty('top', bottomPosition + 'px', 'important');
    imageData.y = bottomPosition;
    console.log(`图片已定位到底部，画布高度: ${canvasHeight}px，图片高度: ${imageHeight}px，底部位置: ${bottomPosition}px`);
    imageContainer.style.setProperty('bottom', '', 'important');
    imageContainer.style.setProperty('transform', '', 'important');
    imageContainer.style.setProperty('margin-top', '', 'important');
    imageContainer.style.setProperty('margin-bottom', '', 'important');
    
    // 更新图片数据
    
    imageData.verticalAlignment = 'bottom';
    
    // 应用底部层级
    applyBottomLayerLevel(imageId);
    
    console.log('图片已吸附到底部');
    
    // 更新设置面板中的图片列表
    const imageOrderList = document.getElementById('imageOrderList');
    if (imageOrderList) {
      imageOrderList.innerHTML = generateImageOrderList(imageId);
    }
  }
}

// 快速对齐图片
function quickAlignImage(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 创建快速对齐菜单
  const menuHTML = `
    <div class="quick-align-menu" style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 2px solid #17a2b8;
      border-radius: 8px;
      padding: 15px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
      z-index: 10001;
      min-width: 200px;
    ">
      <div style="text-align: center; margin-bottom: 15px; color: #17a2b8; font-weight: bold;">快速对齐</div>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        <button onclick="snapImageToTop('${imageId}'); closeQuickAlignMenu();" style="
          padding: 8px 12px;
          background: #f8f9fa;
          color: #333;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        ">⬆️ 顶对齐</button>
        <button onclick="snapImageToCenter('${imageId}'); closeQuickAlignMenu();" style="
          padding: 8px 12px;
          background: #f8f9fa;
          color: #333;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        ">⏹️ 居中对齐</button>
        <button onclick="snapImageToBottom('${imageId}'); closeQuickAlignMenu();" style="
          padding: 8px 12px;
          background: #f8f9fa;
          color: #333;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        ">⬇️ 底对齐</button>
      </div>
      <div style="text-align: center; margin-top: 10px;">
        <button onclick="closeQuickAlignMenu()" style="
          padding: 4px 8px;
          background: #6c757d;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 10px;
        ">取消</button>
      </div>
    </div>
  `;
  
  // 移除现有的菜单
  const existingMenu = document.querySelector('.quick-align-menu');
  if (existingMenu) {
    existingMenu.remove();
  }
  
  // 添加新菜单
  document.body.insertAdjacentHTML('beforeend', menuHTML);
  
  // 添加点击外部关闭功能
  setTimeout(() => {
    document.addEventListener('click', closeQuickAlignMenuOnClickOutside);
  }, 100);
}

// 关闭快速对齐菜单
function closeQuickAlignMenu() {
  const menu = document.querySelector('.quick-align-menu');
  if (menu) {
    menu.remove();
  }
  document.removeEventListener('click', closeQuickAlignMenuOnClickOutside);
}

// 点击外部关闭菜单
function closeQuickAlignMenuOnClickOutside(event) {
  const menu = document.querySelector('.quick-align-menu');
  if (menu && !menu.contains(event.target)) {
    closeQuickAlignMenu();
  }
}

// 移动图片顺序
function moveImageOrder(imageId, direction) {
  const currentIndex = globalImages.findIndex(img => img.id === imageId);
  if (currentIndex === -1) return;
  
  const newIndex = currentIndex + direction;
  if (newIndex < 0 || newIndex >= globalImages.length) return;
  
  // 交换顺序
  const temp = globalImages[currentIndex].order;
  globalImages[currentIndex].order = globalImages[newIndex].order;
  globalImages[newIndex].order = temp;
  
  // 重新排序数组
  globalImages.sort((a, b) => a.order - b.order);
  
  // 只更新顺序指示器，不重新渲染
  const imageContainers = document.querySelectorAll('.global-image-container');
  imageContainers.forEach(container => {
    const containerImageId = container.getAttribute('data-image-id');
    const imageData = globalImages.find(img => img.id === containerImageId);
    if (imageData) {
      const orderIndicator = container.querySelector('.image-order-indicator');
      if (orderIndicator) {
        orderIndicator.textContent = `#${imageData.order + 1}`;
      }
    }
  });
  
  // 更新设置面板中的顺序列表
  const orderList = document.getElementById('imageOrderList');
  if (orderList) {
    orderList.innerHTML = generateImageOrderList(imageId);
  }
}

// 应用全局图片设置
function applyGlobalImageSettings(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (imageData) {
    // 处理置于H5底的情况
    if (imageData.isAtBottom) {
      applyAtBottomPosition(imageId);
      return; // 直接返回，不执行其他更新
    }
    
    // 如果不是背景图片模式，才更新图片元素
    if (!imageData.isBackgroundImage) {
      updateGlobalImageElementWithoutVerticalPosition(imageData);
    }
    
    // 如果设置为背景图片，需要特殊处理
    if (imageData.isBackgroundImage) {
      applyAsBackgroundImage(imageData);
    }
    

    

    
    console.log('图片设置已应用:', imageData);
    console.log('垂直对齐方式:', imageData.verticalAlignment);
    
    // 更新设置面板中的顺序显示
    const panel = document.querySelector('.global-image-settings-panel');
    if (panel) {
      const orderSpan = panel.querySelector('span[style*="color: #4a8df8; font-weight: bold;"]');
      if (orderSpan) {
        orderSpan.textContent = imageData.order + 1;
      }
    }
    
    // 调试：显示图片的实际位置
    setTimeout(() => {
      const imageContainer = document.getElementById(imageId);
      if (imageContainer) {
        const rect = imageContainer.getBoundingClientRect();
        const canvas = document.getElementById('canvas');
        const canvasRect = canvas.getBoundingClientRect();
        console.log('图片实际位置:', {
          top: rect.top - canvasRect.top,
          left: rect.left - canvasRect.left,
          style: {
            top: imageContainer.style.top,
            bottom: imageContainer.style.bottom,
            transform: imageContainer.style.transform,
            marginTop: imageContainer.style.marginTop,
            marginBottom: imageContainer.style.marginBottom,
            visibility: imageContainer.style.visibility,
            display: imageContainer.style.display,
            zIndex: imageContainer.style.zIndex
          },
          classList: imageContainer.className,
          isBackgroundImage: imageData.isBackgroundImage
        });
        
        // 监控样式变化
        const observer = new MutationObserver(function(mutations) {
          mutations.forEach(function(mutation) {
            if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
              console.log('图片样式发生变化:', {
                imageId: imageId,
                oldValue: mutation.oldValue,
                newValue: imageContainer.getAttribute('style'),
                isBackgroundImage: imageData.isBackgroundImage
              });
            }
          });
        });
        
        observer.observe(imageContainer, {
          attributes: true,
          attributeOldValue: true,
          attributeFilter: ['style']
        });
        
        // 5秒后停止监控
        setTimeout(() => {
          observer.disconnect();
        }, 5000);
      }
    }, 200);
  }
}

// 作为背景图片应用
function applyAsBackgroundImage(imageData) {
  const canvas = document.getElementById('canvas');
  if (canvas) {
    // 根据垂直对齐方式设置背景位置
    let backgroundPosition = 'center';
    if (imageData.verticalAlignment) {
      switch (imageData.verticalAlignment) {
        case 'top':
          backgroundPosition = 'center top';
          break;
        case 'center':
          backgroundPosition = 'center center';
          break;
        case 'bottom':
          backgroundPosition = 'center bottom';
          break;
        default:
          backgroundPosition = 'center';
      }
    }
    
    // 设置画布背景
    canvas.style.backgroundImage = `url(${imageData.src})`;
    canvas.style.backgroundSize = imageData.isFullWidth ? '100% auto' : 'cover';
    canvas.style.backgroundPosition = backgroundPosition;
    canvas.style.backgroundRepeat = 'no-repeat';
    canvas.style.backgroundAttachment = 'scroll';
    
    console.log('背景图片设置:', {
      verticalAlignment: imageData.verticalAlignment,
      backgroundPosition: backgroundPosition,
      isFullWidth: imageData.isFullWidth
    });
    
    // 隐藏图片容器（因为已经作为背景显示）
    const imageContainer = document.getElementById(imageData.id);
    if (imageContainer) {
      // 保持垂直对齐样式，只隐藏显示
      imageContainer.style.visibility = 'hidden';
      imageContainer.style.pointerEvents = 'none';
      

    }
    
    console.log('图片已设置为H5背景垫图');
  }
}

// 更新全局图片元素（不更新垂直位置）
function updateGlobalImageElementWithoutVerticalPosition(imageData) {
  const imageContainer = document.getElementById(imageData.id);
  if (imageContainer) {
    // 更新z-index
    imageContainer.style.zIndex = imageData.zIndex;
    
    // 更新CSS类
    imageContainer.classList.remove('full-width', 'background-image', 'align-top', 'align-center', 'align-bottom');
    if (imageData.isFullWidth) {
      imageContainer.classList.add('full-width');
    }
    if (imageData.isBackgroundImage) {
      imageContainer.classList.add('background-image');
    }
    
    // 添加垂直对齐CSS类和data属性（保持垂直对齐）
    imageContainer.classList.add(`align-${imageData.verticalAlign}`);
    imageContainer.setAttribute('data-vertical-align', imageData.verticalAlign);
    
    // 只更新宽度和水平位置，不更新垂直位置
    if (imageData.isFullWidth) {
      const canvas = document.getElementById('canvas');
      if (canvas) {
        const canvasWidth = canvas.offsetWidth;
        imageContainer.style.width = canvasWidth + 'px';
        imageContainer.style.left = '0px';
      }
    } else {
      imageContainer.style.width = imageData.width + 'px';
      imageContainer.style.left = imageData.x + 'px';
      // 设置垂直位置
      if (imageData.y !== null) {
        imageContainer.style.top = imageData.y + 'px';
      }
    }
    
    // 更新图片样式
    const img = imageContainer.querySelector('img');
    if (img) {
      img.style.objectFit = imageData.isFullWidth ? 'cover' : imageData.objectFit;
    }
    
    // 更新顺序指示器
    const orderIndicator = imageContainer.querySelector('.image-order-indicator');
    if (orderIndicator) {
      orderIndicator.textContent = `#${imageData.order + 1}`;
    }
    
    // 更新对齐状态指示器
    const alignIndicator = imageContainer.querySelector('.align-status-indicator');
    if (alignIndicator) {
      alignIndicator.textContent = getAlignText(imageData.verticalAlign);
    }
  }
}

// 更新全局图片元素
function updateGlobalImageElement(imageData) {
  const imageContainer = document.getElementById(imageData.id);
  if (imageContainer) {
    // 更新z-index
    imageContainer.style.zIndex = imageData.zIndex;
    
    // 更新CSS类
    imageContainer.classList.remove('full-width', 'background-image', 'at-bottom', 'align-top', 'align-center', 'align-bottom');
    if (imageData.isFullWidth) {
      imageContainer.classList.add('full-width');
    }
    if (imageData.isBackgroundImage) {
      imageContainer.classList.add('background-image');
    }
    if (imageData.isAtBottom) {
      imageContainer.classList.add('at-bottom');
    }
    
    // 然后更新宽度和水平位置（不更新垂直位置）
    if (imageData.isFullWidth) {
      const canvas = document.getElementById('canvas');
      if (canvas) {
        const canvasWidth = canvas.offsetWidth;
        imageContainer.style.width = canvasWidth + 'px';
        imageContainer.style.left = '0px';
      }
    } else if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.width = imageData.width + 'px';
      imageContainer.style.left = imageData.x + 'px';
    } else {
      imageContainer.style.width = imageData.width + 'px';
      imageContainer.style.left = imageData.x + 'px';
    }
    
    // 更新图片样式
    const img = imageContainer.querySelector('img');
    if (img) {
      img.style.objectFit = imageData.isFullWidth ? 'cover' : imageData.objectFit;
    }
    
    // 更新顺序指示器
    const orderIndicator = imageContainer.querySelector('.image-order-indicator');
    if (orderIndicator) {
      orderIndicator.textContent = `#${imageData.order + 1}`;
    }
    
    // 更新对齐状态指示器
    const alignIndicator = imageContainer.querySelector('.align-status-indicator');
    if (alignIndicator) {
      alignIndicator.textContent = getAlignText(imageData.verticalAlign);
    }
  }
}





// 更新垂直位置
function updateVerticalPosition(imageContainer, imageData) {
  // 直接使用拖拽位置
  if (imageData.y !== null) {
    imageContainer.style.top = imageData.y + 'px';
  }
}



// 关闭全局图片设置面板
function closeGlobalImageSettings() {
  const imageSettingsSection = document.getElementById('imageSettingsSection');
  if (imageSettingsSection) {
    imageSettingsSection.style.display = 'none';
  }
}

// 全局调试函数：测试图片列表点击
window.testImageListClick = function() {
  console.log('=== 测试图片列表点击功能 ===');
  console.log('当前图片数量:', globalImages.length);
  console.log('所有图片:', globalImages);
  
  const imageOrderList = document.getElementById('imageOrderList');
  if (imageOrderList) {
    console.log('图片列表元素存在');
    console.log('图片列表HTML:', imageOrderList.innerHTML);
    
    // 检查所有点击事件
    const listItems = imageOrderList.querySelectorAll('div[onclick]');
    console.log('找到的点击事件数量:', listItems.length);
    
    listItems.forEach((item, index) => {
      console.log(`元素 ${index}:`, item.getAttribute('onclick'));
    });
  } else {
    console.log('图片列表元素不存在');
  }
};

// 图片大小和位置调整函数
function adjustImageWidth(imageId, width) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const newWidth = parseInt(width);
  if (isNaN(newWidth) || newWidth < 50 || newWidth > 800) return;
  
  imageData.width = newWidth;
  
  // 实时更新图片元素
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.width = newWidth + 'px';
    } else if (imageData.isFullWidth) {
      // 全宽模式：不更新宽度
      console.log('全宽模式下不调整宽度');
      return;
    } else {
      // 普通模式
      imageContainer.style.width = newWidth + 'px';
    }
  }
  
  // 更新显示值
  const widthDisplay = document.querySelector('#imageWidthSlider').parentElement.nextElementSibling;
  if (widthDisplay) {
    widthDisplay.textContent = `宽度: ${newWidth}px`;
  }
  
  // 同步滑块和输入框
  const slider = document.getElementById('imageWidthSlider');
  const input = document.getElementById('imageWidthInput');
  if (slider) slider.value = newWidth;
  if (input) input.value = newWidth;
  
  console.log(`图片宽度调整为: ${newWidth}px`);
}

function adjustImageX(imageId, x) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const newX = parseInt(x);
  if (isNaN(newX) || newX < 0 || newX > 800) return;
  
  imageData.x = newX;
  
  // 实时更新图片元素
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.left = newX + 'px';
    } else if (imageData.isFullWidth) {
      // 全宽模式：不更新X位置
      console.log('全宽模式下不调整X位置');
      return;
    } else {
      // 普通模式
      imageContainer.style.left = newX + 'px';
    }
  }
  
  // 更新显示值
  const xDisplay = document.querySelector('#imageXSlider').parentElement.nextElementSibling;
  if (xDisplay) {
    xDisplay.textContent = `X位置: ${newX}px`;
  }
  
  // 同步滑块和输入框
  const slider = document.getElementById('imageXSlider');
  const input = document.getElementById('imageXInput');
  if (slider) slider.value = newX;
  if (input) input.value = newX;
  
  console.log(`图片X位置调整为: ${newX}px`);
}

function adjustImageY(imageId, y) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const newY = parseInt(y);
  if (isNaN(newY) || newY < 0 || newY > 600) return;
  
  imageData.y = newY;
  
  // 实时更新图片元素
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.top = newY + 'px';
    } else if (imageData.isBackgroundImage) {
      // 背景图片模式：不更新Y位置
      console.log('背景图片模式下不调整Y位置');
      return;
    } else {
      // 普通模式
      imageContainer.style.top = newY + 'px';
    }
  }
  
  // 更新显示值
  const yDisplay = document.querySelector('#imageYSlider').parentElement.nextElementSibling;
  if (yDisplay) {
    yDisplay.textContent = `Y位置: ${newY}px`;
  }
  
  // 同步滑块和输入框
  const slider = document.getElementById('imageYSlider');
  const input = document.getElementById('imageYInput');
  if (slider) slider.value = newY;
  if (input) input.value = newY;
  
  console.log(`图片Y位置调整为: ${newY}px`);
}

// 更新图片设置面板中的滑块和输入框值
function updateImageAdjustmentControls(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 更新宽度控制
  const widthSlider = document.getElementById('imageWidthSlider');
  const widthInput = document.getElementById('imageWidthInput');
  const widthDisplay = document.querySelector('#imageWidthSlider').parentElement.nextElementSibling;
  
  if (widthSlider) widthSlider.value = imageData.width;
  if (widthInput) widthInput.value = imageData.width;
  if (widthDisplay) widthDisplay.textContent = `宽度: ${imageData.width}px`;
  
  // 更新X位置控制
  const xSlider = document.getElementById('imageXSlider');
  const xInput = document.getElementById('imageXInput');
  const xDisplay = document.querySelector('#imageXSlider').parentElement.nextElementSibling;
  
  if (xSlider) xSlider.value = imageData.x;
  if (xInput) xInput.value = imageData.x;
  if (xDisplay) xDisplay.textContent = `X位置: ${imageData.x}px`;
  
  // 更新Y位置控制
  const ySlider = document.getElementById('imageYSlider');
  const yInput = document.getElementById('imageYInput');
  const yDisplay = document.querySelector('#imageYSlider').parentElement.nextElementSibling;
  
  if (ySlider) ySlider.value = imageData.y;
  if (yInput) yInput.value = imageData.y;
  if (yDisplay) yDisplay.textContent = `Y位置: ${imageData.y}px`;
}

// 图片居中功能
function centerImageHorizontally(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  
  const canvasWidth = canvas.offsetWidth;
  const imageWidth = imageData.width;
  
  // 计算水平居中位置
  const centerX = Math.max(0, (canvasWidth - imageWidth) / 2);
  
  // 更新图片数据
  imageData.x = Math.round(centerX);
  
  // 实时更新图片元素
  const imageContainer = document.getElementById(imageId);
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.left = centerX + 'px';
    } else if (imageData.isFullWidth) {
      // 全宽模式：不更新X位置
      console.log('全宽模式下不调整X位置');
      return;
    } else {
      // 普通模式
      imageContainer.style.left = centerX + 'px';
    }
  }
  
  // 更新滑块和输入框
  const xSlider = document.getElementById('imageXSlider');
  const xInput = document.getElementById('imageXInput');
  const xDisplay = document.querySelector('#imageXSlider').parentElement.nextElementSibling;
  
  if (xSlider) xSlider.value = imageData.x;
  if (xInput) xInput.value = imageData.x;
  if (xDisplay) xDisplay.textContent = `X位置: ${imageData.x}px`;
  
  console.log(`图片水平居中，X位置: ${imageData.x}px`);
}

function centerImageVertically(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  // 使用统一的画布高度获取函数
  const canvasHeight = getCanvasHeight();
  const imageContainer = document.getElementById(imageId);
  if (!imageContainer) return;
  
  const imageHeight = imageContainer.offsetHeight;
  
  // 计算垂直居中位置
  const centerY = Math.max(0, (canvasHeight - imageHeight) / 2);
  
  // 更新图片数据
  imageData.y = Math.round(centerY);
  
  // 实时更新图片元素
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.top = centerY + 'px';
    } else if (imageData.isBackgroundImage) {
      // 背景图片模式：不更新Y位置
      console.log('背景图片模式下不调整Y位置');
      return;
    } else {
      // 普通模式
      imageContainer.style.top = centerY + 'px';
    }
  }
  
  // 更新滑块和输入框
  const ySlider = document.getElementById('imageYSlider');
  const yInput = document.getElementById('imageYInput');
  const yDisplay = document.querySelector('#imageYSlider').parentElement.nextElementSibling;
  
  if (ySlider) ySlider.value = imageData.y;
  if (yInput) yInput.value = imageData.y;
  if (yDisplay) yDisplay.textContent = `Y位置: ${imageData.y}px`;
  
  console.log(`图片垂直居中，Y位置: ${imageData.y}px`);
}

function centerImageBoth(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const canvas = document.getElementById('canvas');
  if (!canvas) return;
  
  const canvasWidth = canvas.offsetWidth;
  const canvasHeight = canvas.offsetHeight;
  const imageWidth = imageData.width;
  const imageContainer = document.getElementById(imageId);
  if (!imageContainer) return;
  
  const imageHeight = imageContainer.offsetHeight;
  
  // 计算完全居中位置
  const centerX = Math.max(0, (canvasWidth - imageWidth) / 2);
  const centerY = Math.max(0, (canvasHeight - imageHeight) / 2);
  
  // 更新图片数据
  imageData.x = Math.round(centerX);
  imageData.y = Math.round(centerY);
  
  // 实时更新图片元素
  if (imageContainer) {
    // 根据图片模式应用不同的样式
    if (imageData.isAtBottom) {
      // 置于H5底模式：保持原尺寸
      imageContainer.style.left = centerX + 'px';
      imageContainer.style.top = centerY + 'px';
    } else if (imageData.isFullWidth) {
      // 全宽模式：只更新Y位置
      imageContainer.style.top = centerY + 'px';
    } else if (imageData.isBackgroundImage) {
      // 背景图片模式：只更新X位置
      imageContainer.style.left = centerX + 'px';
    } else {
      // 普通模式
      imageContainer.style.left = centerX + 'px';
      imageContainer.style.top = centerY + 'px';
    }
  }
  
  // 更新所有滑块和输入框
  const xSlider = document.getElementById('imageXSlider');
  const xInput = document.getElementById('imageXInput');
  const xDisplay = document.querySelector('#imageXSlider').parentElement.nextElementSibling;
  
  const ySlider = document.getElementById('imageYSlider');
  const yInput = document.getElementById('imageYInput');
  const yDisplay = document.querySelector('#imageYSlider').parentElement.nextElementSibling;
  
  if (xSlider) xSlider.value = imageData.x;
  if (xInput) xInput.value = imageData.x;
  if (xDisplay) xDisplay.textContent = `X位置: ${imageData.x}px`;
  
  if (ySlider) ySlider.value = imageData.y;
  if (yInput) yInput.value = imageData.y;
  if (yDisplay) yDisplay.textContent = `Y位置: ${imageData.y}px`;
  
  console.log(`图片完全居中，X位置: ${imageData.x}px，Y位置: ${imageData.y}px`);
}

// 切换宽高比模式
function toggleAspectRatio(imageId, maintainAspectRatio) {
  console.log('toggleAspectRatio被调用，imageId:', imageId, 'maintainAspectRatio:', maintainAspectRatio);
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) {
    console.error('找不到图片数据:', imageId);
    return;
  }
  
  imageData.maintainAspectRatio = maintainAspectRatio;
  
  // 如果切换到等比例模式，同步Y轴缩放
  if (maintainAspectRatio) {
    imageData.scaleY = imageData.scaleX;
  }
  
  // 更新UI显示
  const scaleYContainer = document.getElementById('scaleYContainer');
  if (scaleYContainer) {
    scaleYContainer.style.display = maintainAspectRatio ? 'none' : 'block';
  }
  
  // 更新Y轴缩放显示
  updateScaleYDisplay(imageId);
  
  // 应用缩放效果到图片
  applyImageScale(imageId);
  
  console.log(`切换宽高比模式: ${maintainAspectRatio ? '等比例' : '不等比例'}`);
}

// 调整X轴缩放
function adjustImageScaleX(imageId, value) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const scaleValue = parseFloat(value);
  imageData.scaleX = scaleValue;
  
  // 如果保持宽高比，同步Y轴缩放
  if (imageData.maintainAspectRatio) {
    imageData.scaleY = scaleValue;
    updateScaleYDisplay(imageId);
  }
  
  // 更新显示
  updateScaleXDisplay(imageId);
  
  // 应用缩放效果到图片
  applyImageScale(imageId);
  
  console.log(`调整X轴缩放: ${scaleValue}`);
}

// 调整Y轴缩放
function adjustImageScaleY(imageId, value) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const scaleValue = parseFloat(value);
  imageData.scaleY = scaleValue;
  
  // 如果保持宽高比，同步X轴缩放
  if (imageData.maintainAspectRatio) {
    imageData.scaleX = scaleValue;
    updateScaleXDisplay(imageId);
  }
  
  // 更新显示
  updateScaleYDisplay(imageId);
  
  // 应用缩放效果到图片
  applyImageScale(imageId);
  
  console.log(`调整Y轴缩放: ${scaleValue}`);
}

// 更新X轴缩放显示
function updateScaleXDisplay(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const xSlider = document.getElementById('imageScaleXSlider');
  const xInput = document.getElementById('imageScaleXInput');
  const xDisplay = document.querySelector('#imageScaleXSlider').parentElement.nextElementSibling;
  
  if (xSlider) xSlider.value = imageData.scaleX;
  if (xInput) xInput.value = imageData.scaleX;
  if (xDisplay) xDisplay.textContent = `X轴缩放: ${imageData.scaleX}`;
}

// 更新Y轴缩放显示
function updateScaleYDisplay(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const ySlider = document.getElementById('imageScaleYSlider');
  const yInput = document.getElementById('imageScaleYInput');
  const yDisplay = document.querySelector('#imageScaleYSlider').parentElement.nextElementSibling;
  
  if (ySlider) ySlider.value = imageData.scaleY;
  if (yInput) yInput.value = imageData.scaleY;
  if (yDisplay) yDisplay.textContent = `Y轴缩放: ${imageData.scaleY}`;
}

// 应用缩放效果到图片
function applyImageScale(imageId) {
  const imageData = globalImages.find(img => img.id === imageId);
  if (!imageData) return;
  
  const imageElement = document.getElementById(imageId);
  if (!imageElement) return;
  
  const img = imageElement.querySelector('img');
  if (!img) return;
  
  // 应用不等比例缩放
  img.style.transform = `scale(${imageData.scaleX}, ${imageData.scaleY})`;
  
  console.log(`应用缩放效果: X=${imageData.scaleX}, Y=${imageData.scaleY}`);
}

// 显示单张图片上传提示
function showSingleImageUploadMessage(fileName) {
  // 移除现有的提示
  const existingMessage = document.querySelector('.upload-success-message');
  if (existingMessage) {
    existingMessage.remove();
  }
  
  // 创建成功提示
  const message = document.createElement('div');
  message.className = 'upload-success-message';
  message.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(135deg, #4a8df8, #667eea);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    z-index: 10001;
    box-shadow: 0 4px 12px rgba(74, 141, 248, 0.3);
    animation: slideDown 0.3s ease;
    text-align: center;
  `;
  
  message.innerHTML = `✅ 成功上传图片: ${fileName}<br><small>图片设置面板已在左侧打开，可调整缩放模式</small>`;
  
  document.body.appendChild(message);
  
  // 3秒后自动移除
  setTimeout(() => {
    if (message.parentNode) {
      message.style.animation = 'slideUp 0.3s ease';
      setTimeout(() => {
        if (message.parentNode) {
          message.remove();
        }
      }, 300);
    }
  }, 4000);
}

// 调试函数：检查所有区域的标题对齐设置
window.debugTitleAlignment = function() {
  console.log('=== 区域标题对齐设置调试 ===');
  contentSections.forEach((section, index) => {
    console.log(`区域 ${index + 1} (${section.id}):`, {
      title: section.title,
      type: section.type,
      titleAlign: section.titleAlign || '未设置',
      subtitleAlign: section.subtitleAlign || '未设置'
    });
    
    // 检查DOM中的实际对齐
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    if (sectionElement) {
      const titleElement = sectionElement.querySelector('.content-title, .section-title-bar, .hero-title');
      if (titleElement) {
        const computedStyle = window.getComputedStyle(titleElement);
        console.log(`  DOM中实际对齐: ${computedStyle.textAlign}`);
      }
    }
  });
  console.log('=== 调试结束 ===');
};

// 改变QR Code垂直位置
function changeQRVerticalPosition(sectionId, position) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const qrElement = sectionElement.querySelector('.qr-code');
  if (!qrElement) return;
  
  // 更新CSS变量
  qrElement.style.setProperty('--qr-vertical-position', position + '%');
  
  // 更新显示值
  const valueElement = document.getElementById(`qrVerticalValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = position + '%';
  }
  
  // 更新配置
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.qrVerticalPosition = parseInt(position);
  }
  
  console.log('QR Code垂直位置已更新:', position + '%');
}

// 改变QR Code缩放
function changeQRScale(sectionId, scale) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const qrElement = sectionElement.querySelector('.qr-code');
  if (!qrElement) return;
  
  // 更新CSS变量
  const scaleValue = scale / 100;
  qrElement.style.setProperty('--qr-scale', scaleValue);
  
  // 更新显示值
  const valueElement = document.getElementById(`qrScaleValue-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = scale + '%';
  }
  
  // 更新配置
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    section.qrScale = parseInt(scale);
  }
  
  console.log('QR Code缩放已更新:', scale + '%');
}

// Hero区域主标题段落样式实时更新
function updateHeroTitleStyleRealTime(sectionId, property, value) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const titleElement = sectionElement.querySelector('.hero-title');
  if (!titleElement) return;
  
  // 应用样式
  titleElement.style[property] = value;
  
  // 更新显示值
  const valueElement = document.getElementById(`heroTitle${property.charAt(0).toUpperCase() + property.slice(1)}Value-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = value;
  }
  
  console.log(`Hero主标题样式实时预览: ${property} = ${value}`);
}

// Hero区域主标题段落样式保存
function updateHeroTitleStyle(sectionId, property, value) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 更新配置
  section[`title${property.charAt(0).toUpperCase() + property.slice(1)}`] = value;
  
  console.log(`Hero主标题样式保存: ${property} = ${value}`);
}

// Hero区域副标题段落样式实时更新
function updateHeroSubtitleStyleRealTime(sectionId, property, value) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  const subtitleElement = sectionElement.querySelector('.hero-subtitle');
  if (!subtitleElement) return;
  
  // 应用样式
  subtitleElement.style[property] = value;
  
  // 更新显示值
  const valueElement = document.getElementById(`heroSubtitle${property.charAt(0).toUpperCase() + property.slice(1)}Value-${sectionId}`);
  if (valueElement) {
    valueElement.textContent = value;
  }
  
  console.log(`Hero副标题样式实时预览: ${property} = ${value}`);
}

// Hero区域副标题段落样式保存
function updateHeroSubtitleStyle(sectionId, property, value) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) return;
  
  // 更新配置
  section[`subtitle${property.charAt(0).toUpperCase() + property.slice(1)}`] = value;
  
  console.log(`Hero副标题样式保存: ${property} = ${value}`);
}


// 编辑模式切换功能
function toggleEditMode() {
  const checkbox = document.getElementById('sectionEditMode');
  const description = document.getElementById('editModeDescription');
  
  if (!checkbox || !description) return;
  
  isSectionEditMode = checkbox.checked;
  
  if (isSectionEditMode) {
    description.textContent = '已开启：可拖动调整区域顺序、删除区域、打开区域设置';
    console.log('切换到分区编辑模式');
  } else {
    description.textContent = '改文字、换图片直接点击即可；开启后可拖动调整区域顺序、删除整块区域';
    console.log('切换到内容编辑模式');
  }
  
  // 更新所有分区的样式和交互
  updateAllSectionsEditMode();

  // 恢复所有保存的状态
  StateManager.restoreAllStates();
}

// 更新所有分区的编辑模式状态
function updateAllSectionsEditMode() {
  const sections = document.querySelectorAll('.section[data-id], .hero[data-id]');
  
  console.log(`=== 更新编辑模式: ${isSectionEditMode ? '分区编辑模式' : '内容编辑模式'} ===`);
  
  sections.forEach(section => {
    if (isSectionEditMode) {
      // 分区编辑模式：启用分区拖拽和控制按钮
      section.classList.add('section-edit-mode');
      section.classList.remove('content-edit-mode');
      section.setAttribute('draggable', 'true');
      
      // 恢复分区的鼠标事件，允许分区交互
      section.style.pointerEvents = 'auto';
      
      // 显示外部控制按钮
      const externalControls = section.querySelector('.external-controls');
      if (externalControls) {
        externalControls.style.display = 'flex';
      }
      
      console.log(`分区 ${section.getAttribute('data-id')} 启用分区编辑模式`);
    } else {
      // 内容编辑模式：禁用分区拖拽，隐藏控制按钮
      section.classList.add('content-edit-mode');
      section.classList.remove('section-edit-mode');
      section.setAttribute('draggable', 'false');
      
      // 关键修改：让分区框不阻挡图片的鼠标事件
      section.style.pointerEvents = 'none';
      
      // 但是要让分区内的文字和表格等内容元素可以交互
      const textElements = section.querySelectorAll('.content-title, .text, .table, .hero-title, .hero-subtitle');
      textElements.forEach(textElement => {
        textElement.style.pointerEvents = 'auto';
      });
      
      // 隐藏外部控制按钮
      const externalControls = section.querySelector('.external-controls');
      if (externalControls) {
        externalControls.style.display = 'none';
      }
      
      // 移除所有可能的边框和轮廓样式
      section.style.border = 'none';
      section.style.outline = 'none';
      section.style.boxShadow = 'none';
      
      console.log(`分区 ${section.getAttribute('data-id')} 启用内容编辑模式，分区框不阻挡鼠标事件，边框已隐藏`);
    }
  });
  
  console.log('=== 编辑模式更新完成 ===');
}

// 修改editSection函数，检查编辑模式
function checkEditModeForSection(sectionId) {
  // 在分区编辑模式下允许显示区域设置面板
  if (isSectionEditMode) {
    return true;
  }
  
  // 在内容编辑模式下，给出友好提示
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(135deg, #ff6b6b, #ee5a6f);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    z-index: 10001;
    box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
    animation: slideDown 0.3s ease;
  `;
  notification.textContent = '请先勾选“区域布局模式”来调整整块区域（改文字直接点击即可）';
  
  document.body.appendChild(notification);
  
  // 3秒后移除提示
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 3000);
  
  return false;
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(() => {
    // 初始化为内容编辑模式
    isSectionEditMode = false;
    updateAllSectionsEditMode();

  // 恢复所有保存的状态
  StateManager.restoreAllStates();
    
    const checkbox = document.getElementById('sectionEditMode');
    const description = document.getElementById('editModeDescription');
    
    if (checkbox) {
      checkbox.checked = false;
    }
    
    if (description) {
      description.textContent = '改文字、换图片直接点击即可；开启后可拖动调整区域顺序、删除整块区域';
    }
    
    console.log('编辑模式已初始化：内容编辑模式');
  }, 500);
});

// 为新创建的分区应用编辑模式
function applyEditModeToNewSection(sectionId) {
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) return;
  
  if (isSectionEditMode) {
    sectionElement.classList.add('section-edit-mode');
    sectionElement.classList.remove('content-edit-mode');
  } else {
    sectionElement.classList.add('content-edit-mode');
    sectionElement.classList.remove('section-edit-mode');
  }
}

// 智能图片自适应画布宽度 - 保持完整性不裁切
function updateFloatingImagesForCanvasWidth(newCanvasWidth) {
  if (!floatingImages || floatingImages.length === 0) return;
  
  const canvas = document.getElementById('canvas');
  const oldCanvasWidth = 1125; // 标准画布宽度作为基准
  const scaleFactor = newCanvasWidth / oldCanvasWidth;
  
  console.log(`智能调整全局图片: 基准${oldCanvasWidth}px -> ${newCanvasWidth}px, 缩放比例: ${scaleFactor.toFixed(3)}`);
  
  floatingImages.forEach(imageData => {
    if (!imageData) return;
    
    const imageElement = document.getElementById(imageData.id);
    if (!imageElement) return;
    
    // 记录原始尺寸（首次调整时）
    if (!imageData.originalDimensions) {
      imageData.originalDimensions = {
        width: imageData.width,
        height: imageData.height,
        x: imageData.x,
        y: imageData.y
      };
    }
    
    const original = imageData.originalDimensions;
    
    if (imageData.zIndex === 0 || imageElement.style.zIndex === '0') {
      // 背景图片：智能适应，保持宽高比
      const newWidth = newCanvasWidth;
      const aspectRatio = original.height / original.width;
      const newHeight = Math.round(newWidth * aspectRatio);
      
      // 如果高度太小，则按高度适应
      const minHeight = 300; // 最小高度
      const finalHeight = Math.max(newHeight, minHeight);
      const finalWidth = finalHeight === minHeight ? Math.round(minHeight / aspectRatio) : newWidth;
      
      imageData.width = finalWidth;
      imageData.height = finalHeight;
      imageData.x = finalWidth > newCanvasWidth ? -(finalWidth - newCanvasWidth) / 2 : 0; // 居中裁切
      
      imageElement.style.width = finalWidth + 'px';
      imageElement.style.height = finalHeight + 'px';
      imageElement.style.left = imageData.x + 'px';
      
      console.log(`背景图片 ${imageData.id}: ${original.width}x${original.height} -> ${finalWidth}x${finalHeight}`);
    } else {
      // 普通图片：按比例缩放，确保完全可见
      let newWidth = Math.round(original.width * scaleFactor);
      let newHeight = Math.round(original.height * scaleFactor);
      let newX = Math.round(original.x * scaleFactor);
      let newY = Math.round(original.y * scaleFactor);
      
      // 确保图片完全在画布内
      if (newX + newWidth > newCanvasWidth) {
        // 如果超出右边界，调整位置
        newX = Math.max(0, newCanvasWidth - newWidth);
      }
      
      // 如果图片仍然太大，按比例缩小
      if (newWidth > newCanvasWidth * 0.9) { // 最大占用90%宽度
        const maxScale = (newCanvasWidth * 0.9) / newWidth;
        newWidth = Math.round(newWidth * maxScale);
        newHeight = Math.round(newHeight * maxScale);
        newX = Math.round((newCanvasWidth - newWidth) / 2); // 居中
      }
      
      imageData.width = newWidth;
      imageData.height = newHeight;
      imageData.x = newX;
      imageData.y = newY;
      
      imageElement.style.width = newWidth + 'px';
      imageElement.style.height = newHeight + 'px';
      imageElement.style.left = newX + 'px';
      imageElement.style.top = newY + 'px';
      
      console.log(`图片 ${imageData.id}: ${original.width}x${original.height} -> ${newWidth}x${newHeight}, 位置: (${newX}, ${newY})`);
    }
  });
  
  // 更新图层面板
  if (typeof updateLayerPanel === 'function') {
    updateLayerPanel();
  }
}

// 重置图片原始尺寸记录（用于重新设定基准）
function resetImageOriginalDimensions() {
  floatingImages.forEach(imageData => {
    if (imageData) {
      delete imageData.originalDimensions;
    }
  });
  console.log('已重置所有图片的原始尺寸记录');
}

// 调试图片拖拽功能
window.debugImageDragging = function() {
  console.log('=== 调试图片拖拽功能 ===');
  
  const images = document.querySelectorAll('.floating-image');
  console.log(`找到 ${images.length} 个浮动图片`);
  
  images.forEach((img, index) => {
    const computedStyle = window.getComputedStyle(img);
    const imageData = floatingImages.find(data => data.id === img.id);
    
    console.log(`图片 ${index + 1} (${img.id}):`, {
      position: computedStyle.position,
      left: computedStyle.left,
      top: computedStyle.top,
      zIndex: computedStyle.zIndex,
      cursor: computedStyle.cursor,
      pointerEvents: computedStyle.pointerEvents,
      width: computedStyle.width,
      height: computedStyle.height,
      数据位置: imageData ? `(${imageData.x}, ${imageData.y})` : '无数据',
      数据尺寸: imageData ? `${imageData.width}x${imageData.height}` : '无数据'
    });
    
    // 检查事件监听器
    const hasMouseDown = img.onmousedown !== null;
    console.log(`图片 ${img.id} 是否有mousedown事件:`, hasMouseDown);
  });
  
  // 检查编辑模式
  console.log('当前编辑模式:', isSectionEditMode ? '分区编辑模式' : '内容编辑模式');
  
  console.log('=== 调试完成 ===');
};

// 测试图片拖拽
window.testImageDrag = function(imageId) {
  const img = document.getElementById(imageId);
  if (!img) {
    console.log('图片不存在:', imageId);
    return;
  }
  
  console.log('测试图片拖拽:', imageId);
  console.log('当前位置:', img.style.left, img.style.top);
  
  // 模拟移动
  const newLeft = (parseInt(img.style.left) || 0) + 50;
  const newTop = (parseInt(img.style.top) || 0) + 50;
  
  img.style.left = newLeft + 'px';
  img.style.top = newTop + 'px';
  
  console.log('移动后位置:', img.style.left, img.style.top);
  
  // 更新数据
  const imageData = floatingImages.find(data => data.id === imageId);
  if (imageData) {
    imageData.x = newLeft;
    imageData.y = newTop;
    console.log('数据已更新');
  }
};

// 图片控制按钮点击处理函数
function handleEditBtnClick(imageId) {
  console.log('编辑图片:', imageId);
  showImageEditor(imageId);
}

function handleDeleteBtnClick(imageId) {
  console.log('删除图片:', imageId);
  if (confirm('确定要删除这张图片吗？')) {
    deleteFloatingImage(imageId);
  }
}

function handleBringFrontBtnClick(imageId) {
  console.log('置顶图片:', imageId);
  const imageData = floatingImages.find(img => img.id === imageId);
  const imageElement = document.getElementById(imageId);
  
  if (imageData && imageElement) {
    // 设置为最高层级
    imageData.zIndex = 100;
    imageElement.style.zIndex = '100';
    
    // 更新全局层级管理器
    globalLayerManager.bringToFront(imageId);
    
    console.log(`图片 ${imageId} 已置顶，z-index: 100`);
  }
}

function handleSendBackBtnClick(imageId) {
  console.log('置底图片:', imageId);
  const imageData = floatingImages.find(img => img.id === imageId);
  const imageElement = document.getElementById(imageId);
  
  if (imageData && imageElement) {
    // 设置为底层，但仍然可以被鼠标识别
    imageData.zIndex = 5; // 比背景(0)高，比普通图片(10)低
    imageElement.style.zIndex = '5';
    
    // 确保图片仍然可以被鼠标事件触及
    imageElement.style.pointerEvents = 'auto';
    
    // 更新全局层级管理器
    globalLayerManager.sendToBack(imageId);
    
    console.log(`图片 ${imageId} 已置底，z-index: 5，保持可点击`);
  }
}

function handleBackgroundBtnClick(imageId) {
  console.log('设为背景图片:', imageId);
  const imageData = floatingImages.find(img => img.id === imageId);
  const imageElement = document.getElementById(imageId);
  
  if (imageData && imageElement) {
    // 设为背景层级，但添加特殊处理确保可以被识别
    imageData.zIndex = 0;
    imageElement.style.zIndex = '0';
    
    // 添加背景图片标识
    imageElement.classList.add('background-image');
    
    // 确保背景图片仍然可以被鼠标事件触及
    imageElement.style.pointerEvents = 'auto';
    
    // 调整画布宽度时，背景图片自动填充
    const canvas = document.getElementById('canvas');
    const canvasWidth = parseInt(canvas.style.width) || 1125;
    imageData.width = canvasWidth;
    imageData.x = 0;
    imageElement.style.width = canvasWidth + 'px';
    imageElement.style.left = '0px';
    
    // 更新全局层级管理器
    globalLayerManager.setAsBackground(imageId);
    
    console.log(`图片 ${imageId} 已设为背景，z-index: 0，保持可点击`);
  }
}

// 删除浮动图片
function deleteFloatingImage(imageId) {
  // 从数组中移除
  const index = floatingImages.findIndex(img => img.id === imageId);
  if (index > -1) {
    floatingImages.splice(index, 1);
  }
  
  // 从DOM中移除
  const imageElement = document.getElementById(imageId);
  if (imageElement) {
    imageElement.remove();
  }
  
  // 从全局层级管理器中移除
  globalLayerManager.removeLayer(imageId);
  
  // 更新图层面板
  if (typeof updateLayerPanel === 'function') {
    updateLayerPanel();
  }
  
  console.log(`图片 ${imageId} 已删除`);
}

// 修复底层图片的鼠标识别问题
function fixBottomImageMouseDetection() {
  console.log('修复底层图片鼠标识别问题');
  
  // 为所有底层图片添加特殊的鼠标事件处理
  const backgroundImages = document.querySelectorAll('.floating-image[style*="z-index: 0"], .floating-image[style*="z-index:0"]');
  const bottomImages = document.querySelectorAll('.floating-image[style*="z-index: 5"], .floating-image[style*="z-index:5"]');
  
  [...backgroundImages, ...bottomImages].forEach(imageElement => {
    // 确保图片可以接收鼠标事件
    imageElement.style.pointerEvents = 'auto';
    
    // 添加更明显的hover效果
    imageElement.addEventListener('mouseenter', function() {
      this.style.outline = '2px dashed rgba(74, 141, 248, 0.6)';
      this.style.cursor = 'move';
      console.log(`鼠标进入底层图片: ${this.id}`);
    });
    
    imageElement.addEventListener('mouseleave', function() {
      this.style.outline = 'none';
      console.log(`鼠标离开底层图片: ${this.id}`);
    });
    
    // 确保点击事件能够触发
    imageElement.addEventListener('click', function(e) {
      e.stopPropagation();
      console.log(`底层图片被点击: ${this.id}`);
      selectFloatingImage(this.id);
      
      if (!e.target.closest('.image-controls-panel')) {
        showImageEditor(this.id);
      }
    });
  });
  
  console.log(`已修复 ${backgroundImages.length + bottomImages.length} 个底层图片的鼠标识别`);
}

// 自动修复所有图片的鼠标识别
function fixAllImageMouseDetection() {
  console.log('=== 修复所有图片的鼠标识别 ===');
  
  const images = document.querySelectorAll('.floating-image');
  
  images.forEach(imageElement => {
    const imageData = floatingImages.find(img => img.id === imageElement.id);
    if (!imageData) return;
    
    // 确保所有图片都可以接收鼠标事件
    imageElement.style.pointerEvents = 'auto';
    
    // 根据z-index添加不同的视觉提示
    const zIndex = parseInt(imageElement.style.zIndex) || imageData.zIndex || 10;
    
    if (zIndex <= 5) {
      // 底层图片：添加更明显的hover效果
      imageElement.addEventListener('mouseenter', function() {
        this.style.outline = '3px dashed rgba(255, 0, 0, 0.8)'; // 红色边框更醒目
        this.style.cursor = 'move';
        console.log(`鼠标进入底层图片: ${this.id} (z-index: ${zIndex})`);
      });
      
      imageElement.addEventListener('mouseleave', function() {
        this.style.outline = 'none';
      });
    } else {
      // 普通图片：正常的hover效果
      imageElement.addEventListener('mouseenter', function() {
        this.style.outline = '2px dashed rgba(74, 141, 248, 0.6)';
        this.style.cursor = 'move';
      });
      
      imageElement.addEventListener('mouseleave', function() {
        this.style.outline = 'none';
      });
    }
    
    console.log(`修复图片 ${imageElement.id} 鼠标识别，z-index: ${zIndex}`);
  });
  
  console.log('=== 修复完成 ===');
}

// 强制修复内容编辑模式下的图片识别问题
function forceFixContentEditMode() {
  console.log('=== 强制修复内容编辑模式下的图片识别问题 ===');
  
  if (isSectionEditMode) {
    console.log('当前是分区编辑模式，无需修复');
    return;
  }
  
  // 强制让所有分区框不阻挡鼠标事件
  const sections = document.querySelectorAll('.section[data-id], .hero[data-id]');
  
  sections.forEach(section => {
    // 让分区框完全不阻挡鼠标事件
    section.style.pointerEvents = 'none';
    section.style.zIndex = '1'; // 确保z-index不会过高
    
    // 让分区内的内容元素可以交互
    const interactiveElements = section.querySelectorAll('.content-title, .text, .table, .hero-title, .hero-subtitle, td, th');
    interactiveElements.forEach(element => {
      element.style.pointerEvents = 'auto';
      element.style.zIndex = '2'; // 稍高于分区，但低于图片
    });
    
    console.log(`修复分区 ${section.getAttribute('data-id')}，pointerEvents: none`);
  });
  
  // 确保所有图片都可以被识别
  const images = document.querySelectorAll('.floating-image');
  images.forEach(imageElement => {
    const imageData = floatingImages.find(img => img.id === imageElement.id);
    if (!imageData) return;
    
    // 确保图片可以接收鼠标事件
    imageElement.style.pointerEvents = 'auto';
    
    const zIndex = parseInt(imageElement.style.zIndex) || imageData.zIndex || 10;
    
    // 根据层级设置不同的识别提示
    if (zIndex <= 5) {
      // 底层图片：更明显的提示
      imageElement.style.cursor = 'move';
      console.log(`底层图片 ${imageData.id} (z-index: ${zIndex}) 已启用鼠标识别`);
    } else {
      // 普通图片
      imageElement.style.cursor = 'move';
      console.log(`图片 ${imageData.id} (z-index: ${zIndex}) 已启用鼠标识别`);
    }
  });
  
  console.log('=== 修复完成！现在底层图片应该可以被识别和拖拽了 ===');
}

// 测试内容编辑模式下的图片拖拽
function testContentModeImageDrag() {
  console.log('=== 测试内容编辑模式下的图片拖拽 ===');
  
  // 先确保在内容编辑模式
  const checkbox = document.getElementById('sectionEditMode');
  if (checkbox && checkbox.checked) {
    console.log('当前是分区编辑模式，切换到内容编辑模式进行测试');
    checkbox.checked = false;
    toggleEditMode();
  }
  
  // 强制修复
  setTimeout(() => {
    forceFixContentEditMode();
    
    // 找到所有图片进行测试标记
    const images = document.querySelectorAll('.floating-image');
    
    if (images.length === 0) {
      console.log('没有找到图片，请先上传图片进行测试');
      return;
    }
    
    images.forEach((imageElement, index) => {
      const imageData = floatingImages.find(img => img.id === imageElement.id);
      if (!imageData) return;
      
      const zIndex = parseInt(imageElement.style.zIndex) || imageData.zIndex || 10;
      
      // 添加测试边框，底层图片用红色，普通图片用蓝色
      if (zIndex <= 5) {
        imageElement.style.border = '4px solid red';
      } else {
        imageElement.style.border = '4px solid blue';
      }
      
      console.log(`图片 ${imageData.id}: z-index=${zIndex}, 位置=(${imageData.x || 0}, ${imageData.y || 0})`);
      
      // 2秒后移除测试边框
      setTimeout(() => {
        imageElement.style.border = '';
      }, 2000);
    });
    
    console.log('=== 图片已用彩色边框标记2秒，请尝试直接点击和拖拽 ===');
    console.log('红色边框 = 底层图片 (z-index ≤ 5)');
    console.log('蓝色边框 = 普通图片 (z-index > 5)');
  }, 100);
}

// 强制隐藏内容编辑模式下的分区边框
function forceHideSectionBorders() {
  console.log('=== 强制隐藏内容编辑模式下的分区边框 ===');
  
  const checkbox = document.getElementById('sectionEditMode');
  const isInSectionEditMode = checkbox && checkbox.checked;
  
  console.log(`当前编辑模式: ${isInSectionEditMode ? '分区编辑模式' : '内容编辑模式'}`);
  
  const sections = document.querySelectorAll('.section[data-id], .hero[data-id]');
  
  sections.forEach(section => {
    if (isInSectionEditMode) {
      // 分区编辑模式：显示边框
      section.style.border = '2px dashed rgba(102, 126, 234, 0.5)';
      section.style.outline = 'none';
      section.classList.add('section-edit-mode');
      section.classList.remove('content-edit-mode');
      
      console.log(`分区 ${section.getAttribute('data-id')} 显示边框（分区编辑模式）`);
    } else {
      // 内容编辑模式：完全隐藏边框
      section.style.border = 'none';
      section.style.outline = 'none';
      section.style.boxShadow = 'none';
      section.classList.add('content-edit-mode');
      section.classList.remove('section-edit-mode');
      
      // 移除hover效果可能添加的边框
      section.addEventListener('mouseenter', function() {
        if (!isSectionEditMode) {
          this.style.border = 'none';
          this.style.outline = 'none';
        }
      });
      
      section.addEventListener('mouseleave', function() {
        if (!isSectionEditMode) {
          this.style.border = 'none';
          this.style.outline = 'none';
        }
      });
      
      console.log(`分区 ${section.getAttribute('data-id')} 隐藏边框（内容编辑模式）`);
    }
  });
  
  console.log('=== 分区边框状态更新完成 ===');
}

// 测试分区边框隐藏功能
function testSectionBorderHiding() {
  console.log('=== 测试分区边框隐藏功能 ===');
  
  // 确保在内容编辑模式
  const checkbox = document.getElementById('sectionEditMode');
  if (checkbox) {
    console.log(`当前分区编辑模式状态: ${checkbox.checked}`);
    
    if (checkbox.checked) {
      console.log('切换到内容编辑模式进行测试');
      checkbox.checked = false;
      toggleEditMode();
    }
  }
  
  // 延迟执行，确保模式切换完成
  setTimeout(() => {
    forceHideSectionBorders();
    
    // 测试标记：给所有分区添加临时背景色，验证边框是否隐藏
    const sections = document.querySelectorAll('.section[data-id], .hero[data-id]');
    sections.forEach((section, index) => {
      // 添加临时背景色，方便观察
      section.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
      
      console.log(`分区 ${section.getAttribute('data-id')}:`);
      console.log(`  - border: ${section.style.border || '默认'}`);
      console.log(`  - outline: ${section.style.outline || '默认'}`);
      console.log(`  - 类名: ${section.className}`);
      
      // 3秒后移除测试背景
      setTimeout(() => {
        section.style.backgroundColor = '';
      }, 3000);
    });
    
    console.log('=== 分区已添加红色背景3秒，请观察是否有边框 ===');
  }, 100);
}

// 测试区域点击功能
function testSectionClick() {
  console.log('=== 测试区域点击功能 ===');
  
  const checkbox = document.getElementById('sectionEditMode');
  console.log(`分区编辑模式状态: ${checkbox ? checkbox.checked : '复选框不存在'}`);
  console.log(`isSectionEditMode变量: ${isSectionEditMode}`);
  
  const sections = document.querySelectorAll('[data-type="section"]');
  console.log(`找到 ${sections.length} 个区域`);
  
  if (sections.length > 0) {
    const firstSection = sections[0];
    const sectionId = firstSection.getAttribute('data-id');
    console.log(`测试点击第一个区域: ${sectionId}`);
    
    // 模拟点击
    const event = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      view: window
    });
    
    firstSection.dispatchEvent(event);
    console.log('已触发点击事件');
  }
  
  console.log('=== 测试完成 ===');
}

// 调试QR Code功能
function debugQRCodeIssue(sectionId = 'qr-section') {
  console.log('=== 调试QR Code功能 ===');
  console.log('目标区域ID:', sectionId);
  
  // 查找区域元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到区域元素');
    return;
  }
  console.log('✅ 找到区域元素');
  
  // 查找QR Code元素
  const qrElement = sectionElement.querySelector('.qr-code');
  if (!qrElement) {
    console.log('❌ 未找到QR Code元素');
    return;
  }
  console.log('✅ 找到QR Code元素');
  
  // 检查当前CSS变量值
  const currentPosition = getComputedStyle(qrElement).getPropertyValue('--qr-vertical-position');
  const currentScale = getComputedStyle(qrElement).getPropertyValue('--qr-scale');
  console.log('当前CSS变量值:');
  console.log('  --qr-vertical-position:', currentPosition);
  console.log('  --qr-scale:', currentScale);
  
  // 检查transform样式
  const computedTransform = getComputedStyle(qrElement).transform;
  console.log('计算后的transform:', computedTransform);
  
  // 检查区域数据
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    console.log('区域数据中的QR设置:');
    console.log('  qrVerticalPosition:', section.qrVerticalPosition);
    console.log('  qrScale:', section.qrScale);
  } else {
    console.log('❌ 未找到区域数据');
  }
  
  // 测试位置调整
  console.log('🧪 测试位置调整 (设置为30%)');
  changeQRVerticalPosition(sectionId, 30);
  
  setTimeout(() => {
    const newPosition = getComputedStyle(qrElement).getPropertyValue('--qr-vertical-position');
    const newTransform = getComputedStyle(qrElement).transform;
    console.log('调整后的CSS变量:', newPosition);
    console.log('调整后的transform:', newTransform);
    
    // 测试缩放调整
    console.log('🧪 测试缩放调整 (设置为150%)');
    changeQRScale(sectionId, 150);
    
    setTimeout(() => {
      const finalScale = getComputedStyle(qrElement).getPropertyValue('--qr-scale');
      const finalTransform = getComputedStyle(qrElement).transform;
      console.log('最终的CSS变量:', finalScale);
      console.log('最终的transform:', finalTransform);
      
      console.log('=== QR Code调试完成 ===');
    }, 100);
  }, 100);
}

// 强制启用区域设置面板功能
function forceEnableSectionPanel() {
  console.log('=== 强制启用区域设置面板功能 ===');
  
  // 确保分区编辑模式已启用
  const checkbox = document.getElementById('sectionEditMode');
  if (checkbox && !checkbox.checked) {
    console.log('启用分区编辑模式');
    checkbox.checked = true;
    toggleEditMode();
  }
  
  // 延迟执行，确保模式切换完成
  setTimeout(() => {
    console.log(`当前isSectionEditMode: ${isSectionEditMode}`);
    
    // 测试区域点击
    testSectionClick();
  }, 100);
}

// 调试QR Code功能
function debugQRCodeIssue(sectionId = 'qr-section') {
  console.log('=== 调试QR Code功能 ===');
  console.log('目标区域ID:', sectionId);
  
  // 查找区域元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到区域元素');
    return;
  }
  console.log('✅ 找到区域元素');
  
  // 查找QR Code元素
  const qrElement = sectionElement.querySelector('.qr-code');
  if (!qrElement) {
    console.log('❌ 未找到QR Code元素');
    return;
  }
  console.log('✅ 找到QR Code元素');
  
  // 检查当前CSS变量值
  const currentPosition = getComputedStyle(qrElement).getPropertyValue('--qr-vertical-position');
  const currentScale = getComputedStyle(qrElement).getPropertyValue('--qr-scale');
  console.log('当前CSS变量值:');
  console.log('  --qr-vertical-position:', currentPosition);
  console.log('  --qr-scale:', currentScale);
  
  // 检查transform样式
  const computedTransform = getComputedStyle(qrElement).transform;
  console.log('计算后的transform:', computedTransform);
  
  // 检查区域数据
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    console.log('区域数据中的QR设置:');
    console.log('  qrVerticalPosition:', section.qrVerticalPosition);
    console.log('  qrScale:', section.qrScale);
  } else {
    console.log('❌ 未找到区域数据');
  }
  
  // 测试位置调整
  console.log('🧪 测试位置调整 (设置为30%)');
  changeQRVerticalPosition(sectionId, 30);
  
  setTimeout(() => {
    const newPosition = getComputedStyle(qrElement).getPropertyValue('--qr-vertical-position');
    const newTransform = getComputedStyle(qrElement).transform;
    console.log('调整后的CSS变量:', newPosition);
    console.log('调整后的transform:', newTransform);
    
    // 测试缩放调整
    console.log('🧪 测试缩放调整 (设置为150%)');
    changeQRScale(sectionId, 150);
    
    setTimeout(() => {
      const finalScale = getComputedStyle(qrElement).getPropertyValue('--qr-scale');
      const finalTransform = getComputedStyle(qrElement).transform;
      console.log('最终的CSS变量:', finalScale);
      console.log('最终的transform:', finalTransform);
      
      console.log('=== QR Code调试完成 ===');
    }, 100);
  }, 100);
}

// 将调试函数暴露到全局
window.debugQRCodeIssue = debugQRCodeIssue;

// 将调试函数暴露到全局
window.debugQRCodeIssue = debugQRCodeIssue;

// 调试Logo功能
function debugLogoIssue(sectionId) {
  console.log('=== 调试Logo功能 ===');
  console.log('目标区域ID:', sectionId);
  
  // 查找区域元素
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到区域元素');
    return;
  }
  console.log('✅ 找到区域元素');
  
  // 查找Logo元素
  const logoElement = sectionElement.querySelector('.logo');
  if (!logoElement) {
    console.log('❌ 未找到Logo元素');
    return;
  }
  console.log('✅ 找到Logo元素');
  
  // 检查当前CSS变量值
  const currentPosition = getComputedStyle(logoElement).getPropertyValue('--logo-vertical-position');
  const currentScale = getComputedStyle(logoElement).getPropertyValue('--logo-scale');
  console.log('当前CSS变量值:');
  console.log('  --logo-vertical-position:', currentPosition);
  console.log('  --logo-scale:', currentScale);
  
  // 检查transform样式
  const computedTransform = getComputedStyle(logoElement).transform;
  console.log('计算后的transform:', computedTransform);
  
  // 检查区域数据
  const section = contentSections.find(s => s.id === sectionId);
  if (section) {
    console.log('区域数据中的Logo设置:');
    console.log('  logoVerticalPosition:', section.logoVerticalPosition);
    console.log('  logoScale:', section.logoScale);
  } else {
    console.log('❌ 未找到区域数据');
  }
  
  // 测试位置调整
  console.log('🧪 测试位置调整 (设置为30px)');
  changeLogoVerticalPosition(sectionId, 30);
  
  setTimeout(() => {
    const newPosition = getComputedStyle(logoElement).getPropertyValue('--logo-vertical-position');
    const newTransform = getComputedStyle(logoElement).transform;
    console.log('调整后的CSS变量:', newPosition);
    console.log('调整后的transform:', newTransform);
    
    // 测试缩放调整
    console.log('🧪 测试缩放调整 (设置为150%)');
    changeLogoScale(sectionId, 150);
    
    setTimeout(() => {
      const finalScale = getComputedStyle(logoElement).getPropertyValue('--logo-scale');
      const finalTransform = getComputedStyle(logoElement).transform;
      console.log('最终的CSS变量:', finalScale);
      console.log('最终的transform:', finalTransform);
      
      console.log('=== Logo调试完成 ===');
    }, 100);
  }, 100);
}

// 将调试函数暴露到全局
window.debugLogoIssue = debugLogoIssue;

// 修复区域拖拽后CSS变量失效的问题
function fixCSSVariablesAfterResize(sectionId) {
  console.log('=== 修复区域拖拽后的CSS变量 ===');
  console.log('目标区域ID:', sectionId);
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到区域元素');
    return;
  }
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到区域数据');
    return;
  }
  
  // 1. 修复QR Code的CSS变量
  const qrElement = sectionElement.querySelector('.qr-code');
  if (qrElement) {
    console.log('🔧 修复QR Code CSS变量');
    
    // 重新设置QR Code的CSS变量
    if (section.qrVerticalPosition !== undefined) {
      qrElement.style.setProperty('--qr-vertical-position', section.qrVerticalPosition + '%');
      console.log('  重设QR垂直位置:', section.qrVerticalPosition + '%');
    }
    
    if (section.qrScale !== undefined) {
      qrElement.style.setProperty('--qr-scale', (section.qrScale / 100));
      console.log('  重设QR缩放:', section.qrScale + '%');
    }
    
    // 强制重新计算transform
    qrElement.style.transform = `translateY(calc(var(--qr-vertical-position, 50%) - 50%)) scale(var(--qr-scale, 1))`;
  }
  
  // 2. 修复Logo的CSS变量
  const logoElement = sectionElement.querySelector('.logo');
  if (logoElement) {
    console.log('🔧 修复Logo CSS变量');
    
    // 重新设置Logo的CSS变量
    if (section.logoVerticalPosition !== undefined) {
      logoElement.style.setProperty('--logo-vertical-position', section.logoVerticalPosition + 'px');
      console.log('  重设Logo垂直位置:', section.logoVerticalPosition + 'px');
    }
    
    if (section.logoScale !== undefined) {
      logoElement.style.setProperty('--logo-scale', (section.logoScale / 100));
      console.log('  重设Logo缩放:', section.logoScale + '%');
    }
    
    // 强制重新计算transform（针对Hero区域的Logo）
    if (section.type === 'hero') {
      logoElement.style.transform = `translateX(-50%) scale(var(--logo-scale, 1))`;
      logoElement.style.top = `var(--logo-vertical-position, 20px)`;
    }
  }
  
  // 3. 强制重新渲染
  sectionElement.style.display = 'none';
  sectionElement.offsetHeight; // 触发重排
  sectionElement.style.display = '';
  
  console.log('✅ CSS变量修复完成');
}

// 将修复函数暴露到全局
window.fixCSSVariablesAfterResize = fixCSSVariablesAfterResize;

// 自动修复：在区域高度调整完成后自动调用修复函数
const originalMouseUpHandler = document.onmouseup;
document.addEventListener('mouseup', function(e) {
  // 如果刚才在拖拽裁切手柄
  if (window.currentDraggedSectionId) {
    setTimeout(() => {
      fixCSSVariablesAfterResize(window.currentDraggedSectionId);
      window.currentDraggedSectionId = null;
    }, 100);
  }
});

// 快速测试和修复CSS变量问题
function testAndFixCSSVariables(sectionId = 'qr-section') {
  console.log('🧪 测试并修复CSS变量问题');
  
  // 1. 先测试当前状态
  console.log('--- 修复前测试 ---');
  if (sectionId === 'qr-section' || sectionId.includes('qr')) {
    debugQRCodeIssue(sectionId);
  } else {
    debugLogoIssue(sectionId);
  }
  
  // 2. 应用修复
  setTimeout(() => {
    console.log('--- 应用修复 ---');
    fixCSSVariablesAfterResize(sectionId);
    
    // 3. 修复后再次测试
    setTimeout(() => {
      console.log('--- 修复后测试 ---');
      if (sectionId === 'qr-section' || sectionId.includes('qr')) {
        debugQRCodeIssue(sectionId);
      } else {
        debugLogoIssue(sectionId);
      }
    }, 200);
  }, 1000);
}

// 暴露到全局
window.testAndFixCSSVariables = testAndFixCSSVariables;

// 状态保存和恢复系统
const StateManager = {
  // 保存的状态数据
  savedStates: {},
  
  // 保存所有区域的当前状态
  saveAllStates: function() {
    console.log('🔄 保存所有区域状态...');
    
    this.savedStates = {};
    
    // 遍历所有区域
    const sections = document.querySelectorAll('[data-id]');
    sections.forEach(sectionElement => {
      const sectionId = sectionElement.getAttribute('data-id');
      if (!sectionId) return;
      
      this.savedStates[sectionId] = this.saveSectionState(sectionElement);
    });
    
    console.log('✅ 状态保存完成，共保存', Object.keys(this.savedStates).length, '个区域');
    return this.savedStates;
  },
  
  // 保存单个区域的状态
  saveSectionState: function(sectionElement) {
    const state = {
      // 区域本身的状态
      height: sectionElement.style.height || sectionElement.offsetHeight + 'px',
      minHeight: sectionElement.style.minHeight,
      transform: sectionElement.style.transform,
      
      // QR Code状态
      qrCode: null,
      
      // Logo状态
      logo: null,
      
      // 浮动图片状态
      floatingImages: [],
      
      // 复制内容框状态
      copiedTextElements: []
    };
    
    // 保存QR Code状态
    const qrElement = sectionElement.querySelector('.qr-code');
    if (qrElement) {
      const imgElement = qrElement.querySelector('img');
      state.qrCode = {
        verticalPosition: qrElement.style.getPropertyValue('--qr-vertical-position'),
        scale: qrElement.style.getPropertyValue('--qr-scale'),
        transform: qrElement.style.transform,
        className: qrElement.className,
        // 保存图片src数据
        imageSrc: imgElement ? imgElement.src : ''
      };
    }
    
    // 保存Logo状态
    const logoElement = sectionElement.querySelector('.logo');
    if (logoElement) {
      state.logo = {
        verticalPosition: logoElement.style.getPropertyValue('--logo-vertical-position'),
        scale: logoElement.style.getPropertyValue('--logo-scale'),
        transform: logoElement.style.transform,
        top: logoElement.style.top,
        left: logoElement.style.left
      };
    }
    
    // 保存浮动图片状态
    const floatingImages = sectionElement.querySelectorAll('.floating-image');
    floatingImages.forEach(imgElement => {
      if (imgElement.id) {
        state.floatingImages.push({
          id: imgElement.id,
          left: imgElement.style.left,
          top: imgElement.style.top,
          width: imgElement.style.width,
          height: imgElement.style.height,
          transform: imgElement.style.transform,
          zIndex: imgElement.style.zIndex
        });
      }
    });
    
    // 保存复制内容框状态
    const copiedTextElements = sectionElement.querySelectorAll('.text-container');
    copiedTextElements.forEach(container => {
      const textElement = container.querySelector('.text[data-copied-text="true"]');
      if (textElement) {
        state.copiedTextElements.push({
          textId: textElement.getAttribute('data-text-id'),
          content: textElement.textContent,
          position: container.nextSibling ? 'after' : 'last'
        });
      }
    });
    
    return state;
  },
  
  // 恢复所有区域的状态
  restoreAllStates: function() {
    console.log('🔄 恢复所有区域状态...');
    
    let restoredCount = 0;
    
    // 延迟执行，确保DOM完全渲染
    setTimeout(() => {
      Object.keys(this.savedStates).forEach(sectionId => {
        const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
        if (sectionElement && this.savedStates[sectionId]) {
          this.restoreSectionState(sectionElement, this.savedStates[sectionId]);
          restoredCount++;
        }
      });
      
      console.log('✅ 状态恢复完成，共恢复', restoredCount, '个区域');
      
      // 恢复完成后重新修复CSS变量
      setTimeout(() => {
        Object.keys(this.savedStates).forEach(sectionId => {
          if (this.savedStates[sectionId].qrCode || this.savedStates[sectionId].logo) {
            fixCSSVariablesAfterResize(sectionId);
          }
        });
      }, 100);
    }, 50);
  },
  
  // 恢复单个区域的状态
  restoreSectionState: function(sectionElement, state) {
    const sectionId = sectionElement.getAttribute('data-id');
    
    // 恢复区域本身的状态
    if (state.height) {
      sectionElement.style.height = state.height;
    }
    if (state.minHeight) {
      sectionElement.style.minHeight = state.minHeight;
    }
    if (state.transform) {
      sectionElement.style.transform = state.transform;
    }
    
    // 恢复QR Code状态
    if (state.qrCode) {
      const qrElement = sectionElement.querySelector('.qr-code');
      if (qrElement) {
        if (state.qrCode.verticalPosition) {
          qrElement.style.setProperty('--qr-vertical-position', state.qrCode.verticalPosition);
        }
        if (state.qrCode.scale) {
          qrElement.style.setProperty('--qr-scale', state.qrCode.scale);
        }
        if (state.qrCode.transform) {
          qrElement.style.transform = state.qrCode.transform;
        }
        if (state.qrCode.className) {
          qrElement.className = state.qrCode.className;
        }
        // 恢复图片src数据
        if (state.qrCode.imageSrc) {
          const imgElement = qrElement.querySelector('img');
          if (imgElement) {
            imgElement.src = state.qrCode.imageSrc;
          }
        }
      }
    }
    
    // 恢复Logo状态
    if (state.logo) {
      const logoElement = sectionElement.querySelector('.logo');
      if (logoElement) {
        if (state.logo.verticalPosition) {
          logoElement.style.setProperty('--logo-vertical-position', state.logo.verticalPosition);
        }
        if (state.logo.scale) {
          logoElement.style.setProperty('--logo-scale', state.logo.scale);
        }
        if (state.logo.transform) {
          logoElement.style.transform = state.logo.transform;
        }
        if (state.logo.top) {
          logoElement.style.top = state.logo.top;
        }
        if (state.logo.left) {
          logoElement.style.left = state.logo.left;
        }
      }
    }
    
    // 恢复浮动图片状态
    if (state.floatingImages && state.floatingImages.length > 0) {
      state.floatingImages.forEach(imgState => {
        const imgElement = document.getElementById(imgState.id);
        if (imgElement) {
          if (imgState.left) imgElement.style.left = imgState.left;
          if (imgState.top) imgElement.style.top = imgState.top;
          if (imgState.width) imgElement.style.width = imgState.width;
          if (imgState.height) imgElement.style.height = imgState.height;
          if (imgState.transform) imgElement.style.transform = imgState.transform;
          if (imgState.zIndex) imgElement.style.zIndex = imgState.zIndex;
        }
      });
    }
    
    // 恢复复制内容框状态
    if (state.copiedTextElements && state.copiedTextElements.length > 0) {
      state.copiedTextElements.forEach(textState => {
        // 查找原始文本元素作为插入位置
        const originalTextElement = sectionElement.querySelector('.text:not([data-copied-text="true"])');
        if (originalTextElement) {
          // 创建新的复制内容框
          const newTextElement = document.createElement('div');
          newTextElement.className = 'text';
          newTextElement.setAttribute('data-text-id', textState.textId);
          newTextElement.setAttribute('data-copied-text', 'true');
          newTextElement.contentEditable = true;
          newTextElement.setAttribute('data-placeholder', '点击编辑文本内容');
          newTextElement.textContent = textState.content;
          
          // 添加编辑事件
          newTextElement.addEventListener('input', function() {
            console.log('内容已更新:', this.textContent);
          });
          
          newTextElement.addEventListener('click', function(e) {
            e.stopPropagation();
            this.focus();
          });
          
          newTextElement.addEventListener('blur', function() {
            if (this.textContent.trim() === '') {
              this.textContent = '新增内容框 - 点击编辑';
            }
          });
          
          // 创建删除按钮
          const deleteButton = document.createElement('button');
          deleteButton.className = 'text-delete-btn';
          deleteButton.innerHTML = '×';
          deleteButton.title = '删除内容框';
          deleteButton.style.cssText = `
            position: absolute;
            top: -8px;
            right: -8px;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: #ff4757;
            color: white;
            border: none;
            cursor: pointer;
            font-size: 14px;
            line-height: 1;
            display: none;
            z-index: 1000;
            transition: all 0.2s ease;
          `;
          
          deleteButton.addEventListener('click', function(e) {
            e.stopPropagation();
            newTextElement.parentNode.remove();
            console.log('删除内容框:', textState.textId);
          });
          
          // 创建容器
          const container = document.createElement('div');
          container.className = 'text-container';
          container.style.cssText = `
            position: relative;
            margin: 10px 0;
            padding: 0;
            border: none;
            border-radius: 4px;
            background-color: transparent;
            transition: all 0.3s ease;
          `;
          
          // 显示/隐藏删除按钮
          container.addEventListener('mouseenter', function() {
            deleteButton.style.display = 'block';
          });
          
          container.addEventListener('mouseleave', function() {
            deleteButton.style.display = 'none';
          });
          
          // 组装元素
          container.appendChild(newTextElement);
          container.appendChild(deleteButton);
          
          // 插入到原始文本元素之后
          originalTextElement.parentNode.insertBefore(container, originalTextElement.nextSibling);
        }
      });
    }
    
    console.log('恢复区域状态:', sectionId);
  }
};

// 将StateManager暴露到全局
window.StateManager = StateManager;

// 测试状态保存和恢复功能
function testStateManagement() {
  console.log('🧪 测试状态保存和恢复功能');
  
  // 1. 先调整一些参数
  console.log('--- 步骤1：调整参数 ---');
  changeQRVerticalPosition('qr-section', 80);
  changeQRScale('qr-section', 150);
  changeLogoVerticalPosition('hero', 60);
  changeLogoScale('hero', 120);
  
  // 2. 手动保存状态
  setTimeout(() => {
    console.log('--- 步骤2：保存当前状态 ---');
    const savedStates = StateManager.saveAllStates();
    console.log('保存的状态:', savedStates);
    
    // 3. 触发重新渲染（模拟删除区域等操作）
    setTimeout(() => {
      console.log('--- 步骤3：触发重新渲染 ---');
      renderContent();
      
      // 4. 检查状态是否恢复
      setTimeout(() => {
        console.log('--- 步骤4：检查状态恢复 ---');
        debugQRCodeIssue('qr-section');
        debugLogoIssue('hero');
        
        console.log('=== 状态管理测试完成 ===');
      }, 1000);
    }, 1000);
  }, 1000);
}

// 快速测试删除区域功能
function testDeleteSection() {
  console.log('🧪 测试删除区域时的状态保持');
  
  // 1. 调整参数
  console.log('调整QR Code参数...');
  changeQRVerticalPosition('qr-section', 75);
  changeQRScale('qr-section', 130);
  
  // 2. 等待2秒后删除一个不相关的区域
  setTimeout(() => {
    console.log('删除一个区域（应该保持其他区域的设置）...');
    
    // 找一个可以删除的区域
    const sectionsToDelete = contentSections.filter(s => s.id !== 'qr-section' && s.id !== 'hero');
    if (sectionsToDelete.length > 0) {
      const sectionToDelete = sectionsToDelete[0];
      console.log('删除区域:', sectionToDelete.id);
      deleteSection(sectionToDelete.id);
      
      // 3. 检查QR Code设置是否保持
      setTimeout(() => {
        console.log('检查QR Code设置是否保持...');
        debugQRCodeIssue('qr-section');
      }, 1000);
    } else {
      console.log('没有可删除的区域');
    }
  }, 2000);
}

// 暴露测试函数到全局
window.testStateManagement = testStateManagement;
window.testDeleteSection = testDeleteSection;

// 测试QR code上传修复效果
function testQRCodeUploadFix() {
  console.log('🧪 测试QR code上传修复效果');
  
  // 1. 检查当前QR code状态
  console.log('--- 检查当前QR code状态 ---');
  const qrElements = document.querySelectorAll('.qr-code');
  
  if (qrElements.length === 0) {
    console.log('❌ 没有找到QR code元素');
    return;
  }
  
  qrElements.forEach((qrElement, index) => {
    const parentSection = qrElement.closest('[data-id]');
    const sectionId = parentSection?.getAttribute('data-id');
    const imgElement = qrElement.querySelector('img');
    
    console.log(`QR code ${index + 1}:`, {
      sectionId: sectionId,
      hasImage: qrElement.classList.contains('has-image'),
      imageSrc: imgElement?.src?.substring(0, 50) + '...',
      hasOnclick: !!qrElement.onclick
    });
    
    // 检查对应的section数据
    const section = contentSections.find(s => s.id === sectionId);
    if (section) {
      console.log(`  对应section数据:`, {
        hasQrCode: !!section.qrCode,
        qrCodeLength: section.qrCode ? section.qrCode.length : 0
      });
    }
  });
  
  // 2. 测试状态保存和恢复
  console.log('--- 测试状态保存和恢复 ---');
  const savedStates = StateManager.saveAllStates();
  
  // 检查保存的QR code状态
  Object.keys(savedStates).forEach(sectionId => {
    if (savedStates[sectionId].qrCode) {
      console.log(`保存的QR code状态 (${sectionId}):`, {
        hasImageSrc: !!savedStates[sectionId].qrCode.imageSrc,
        imageSrcLength: savedStates[sectionId].qrCode.imageSrc?.length || 0,
        className: savedStates[sectionId].qrCode.className
      });
    }
  });
  
  // 3. 模拟状态恢复
  setTimeout(() => {
    console.log('--- 模拟状态恢复 ---');
    StateManager.restoreAllStates();
    
    // 检查恢复后的状态
    setTimeout(() => {
      const qrElementsAfter = document.querySelectorAll('.qr-code');
      qrElementsAfter.forEach((qrElement, index) => {
        const imgElement = qrElement.querySelector('img');
        console.log(`恢复后QR code ${index + 1}:`, {
          hasImage: qrElement.classList.contains('has-image'),
          imageSrc: imgElement?.src?.substring(0, 50) + '...'
        });
      });
      
      console.log('=== QR code上传修复测试完成 ===');
    }, 100);
  }, 1000);
}

// 暴露到全局
window.testQRCodeUploadFix = testQRCodeUploadFix;

// 调试标题框宽度在样式编辑时被重置的问题
function debugTitleStyleWidthReset(sectionId) {
  console.log('🔍 调试标题样式编辑时宽度重置问题');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  // 1. 设置一个测试宽度
  const testWidth = 550;
  console.log(`--- 步骤1：设置标题框宽度为 ${testWidth}px ---`);
  updateTitleBarWidth(sectionId, testWidth);
  updateTitleBarWidthRealTime(sectionId, testWidth);
  
  setTimeout(() => {
    const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
    if (!titleElement) {
      console.log('❌ 未找到标题元素');
      return;
    }
    
    console.log('设置后状态:');
    console.log('  DOM宽度:', titleElement.style.width);
    console.log('  section.titleBarWidth:', section.titleBarWidth);
    console.log('  section.titleBarStyle:', section.titleBarStyle);
    
    // 2. 监听样式编辑的影响
    console.log('--- 步骤2：监听样式编辑影响 ---');
    console.log('请现在点击标题样式编辑按钮并选择样式...');
    
    // 定期检查宽度变化
    let checkCount = 0;
    const maxChecks = 30; // 30秒监控
    
    const checkInterval = setInterval(() => {
      checkCount++;
      const currentDOMWidth = titleElement.style.width;
      const currentSectionWidth = section.titleBarWidth;
      
      console.log(`检查 ${checkCount}/${maxChecks}:`, {
        DOM宽度: currentDOMWidth,
        section宽度: currentSectionWidth,
        titleBarStyle: section.titleBarStyle ? {
          widthType: section.titleBarStyle.widthType,
          widthValue: section.titleBarStyle.widthValue
        } : '未设置'
      });
      
      // 检测到宽度被重置
      if (currentDOMWidth !== testWidth + 'px') {
        console.log('🚨 检测到DOM宽度被重置!');
        console.log('  原始宽度:', testWidth + 'px');
        console.log('  当前宽度:', currentDOMWidth);
        console.log('  section.titleBarWidth:', currentSectionWidth);
        
        // 分析原因
        if (section.titleBarStyle) {
          console.log('  样式设置影响:');
          console.log('    widthType:', section.titleBarStyle.widthType);
          console.log('    widthValue:', section.titleBarStyle.widthValue);
        }
        
        console.log('🔧 尝试修复...');
        // 强制恢复宽度
        titleElement.style.width = testWidth + 'px';
        titleElement.style.maxWidth = testWidth + 'px';
        titleElement.style.minWidth = testWidth + 'px';
        section.titleBarWidth = testWidth;
        
        console.log('✅ 已强制恢复宽度');
      }
      
      if (checkCount >= maxChecks) {
        clearInterval(checkInterval);
        console.log('=== 监控结束 ===');
      }
    }, 1000);
    
  }, 500);
}

// 修复标题样式编辑时宽度重置的问题
function fixTitleStyleWidthReset() {
  console.log('🔧 修复标题样式编辑时宽度重置问题');
  
  // 保存原有的applyTitleBarStyleToElement函数
  const originalApplyTitleBarStyleToElement = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  // 重写applyTitleBarStyleToElement函数
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🛡️ 增强版应用样式到元素:', section.id);
    
    // 在应用样式前，保存当前的滑块宽度设置
    const savedSliderWidth = section.titleBarWidth;
    console.log('保存的滑块宽度:', savedSliderWidth);
    
    // 调用原有函数
    const result = originalApplyTitleBarStyleToElement.call(this, section);
    
    // 应用样式后，强制恢复滑块宽度设置
    if (savedSliderWidth && savedSliderWidth > 0) {
      console.log('🔄 强制恢复滑块宽度设置:', savedSliderWidth + 'px');
      
      const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
      if (sectionElement) {
        const titleElements = sectionElement.querySelectorAll('.content-title, .section-title-bar');
        titleElements.forEach(titleElement => {
          titleElement.style.width = savedSliderWidth + 'px';
          titleElement.style.maxWidth = savedSliderWidth + 'px';
          titleElement.style.minWidth = savedSliderWidth + 'px';
        });
      }
      
      // 确保section数据也保持
      section.titleBarWidth = savedSliderWidth;
    }
    
    return result;
  };
  
  console.log('✅ 标题样式编辑宽度重置修复已应用');
}

// 暴露到全局
window.debugTitleStyleWidthReset = debugTitleStyleWidthReset;
window.fixTitleStyleWidthReset = fixTitleStyleWidthReset;

// 自动应用修复
fixTitleStyleWidthReset();

// 调试标题框位置偏移问题
function debugTitlePositionShift(sectionId) {
  console.log('🔍 调试标题框位置偏移问题');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到section元素');
    return;
  }
  
  const titleElement = sectionElement.querySelector('.content-title, .section-title-bar');
  if (!titleElement) {
    console.log('❌ 未找到标题元素');
    return;
  }
  
  // 记录样式编辑前的状态
  console.log('--- 样式编辑前的状态 ---');
  const beforeState = {
    textAlign: window.getComputedStyle(titleElement).textAlign,
    width: titleElement.style.width,
    maxWidth: titleElement.style.maxWidth,
    minWidth: titleElement.style.minWidth,
    position: window.getComputedStyle(titleElement).position,
    left: window.getComputedStyle(titleElement).left,
    right: window.getComputedStyle(titleElement).right,
    margin: window.getComputedStyle(titleElement).margin,
    marginLeft: window.getComputedStyle(titleElement).marginLeft,
    marginRight: window.getComputedStyle(titleElement).marginRight,
    paddingLeft: window.getComputedStyle(titleElement).paddingLeft,
    paddingRight: window.getComputedStyle(titleElement).paddingRight,
    display: window.getComputedStyle(titleElement).display,
    justifyContent: window.getComputedStyle(titleElement).justifyContent,
    alignItems: window.getComputedStyle(titleElement).alignItems,
    flexDirection: window.getComputedStyle(titleElement).flexDirection,
    offsetLeft: titleElement.offsetLeft,
    offsetTop: titleElement.offsetTop,
    clientLeft: titleElement.clientLeft,
    getBoundingClientRect: titleElement.getBoundingClientRect()
  };
  
  console.log('样式编辑前状态:', beforeState);
  
  // 保存原始的applyTitleBarStyleToElement函数
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  // 创建监控版本
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🎯 监控样式应用过程...');
    
    // 应用样式前再次记录
    console.log('--- 样式应用前最后状态 ---');
    const justBeforeState = {
      textAlign: window.getComputedStyle(titleElement).textAlign,
      width: titleElement.style.width,
      offsetLeft: titleElement.offsetLeft,
      getBoundingClientRect: titleElement.getBoundingClientRect()
    };
    console.log('应用前最后状态:', justBeforeState);
    
    // 调用原始函数
    const result = originalApply.call(this, section);
    
    // 应用后立即检查
    setTimeout(() => {
      console.log('--- 样式应用后状态 ---');
      const afterState = {
        textAlign: window.getComputedStyle(titleElement).textAlign,
        width: titleElement.style.width,
        maxWidth: titleElement.style.maxWidth,
        minWidth: titleElement.style.minWidth,
        position: window.getComputedStyle(titleElement).position,
        left: window.getComputedStyle(titleElement).left,
        right: window.getComputedStyle(titleElement).right,
        margin: window.getComputedStyle(titleElement).margin,
        marginLeft: window.getComputedStyle(titleElement).marginLeft,
        marginRight: window.getComputedStyle(titleElement).marginRight,
        paddingLeft: window.getComputedStyle(titleElement).paddingLeft,
        paddingRight: window.getComputedStyle(titleElement).paddingRight,
        display: window.getComputedStyle(titleElement).display,
        justifyContent: window.getComputedStyle(titleElement).justifyContent,
        alignItems: window.getComputedStyle(titleElement).alignItems,
        flexDirection: window.getComputedStyle(titleElement).flexDirection,
        offsetLeft: titleElement.offsetLeft,
        offsetTop: titleElement.offsetTop,
        clientLeft: titleElement.clientLeft,
        getBoundingClientRect: titleElement.getBoundingClientRect()
      };
      
      console.log('样式应用后状态:', afterState);
      
      // 比较变化
      console.log('--- 变化对比 ---');
      Object.keys(beforeState).forEach(key => {
        if (key === 'getBoundingClientRect') {
          const beforeRect = beforeState[key];
          const afterRect = afterState[key];
          if (beforeRect.left !== afterRect.left || beforeRect.top !== afterRect.top) {
            console.log(`🚨 ${key} 位置变化:`, {
              before: { left: beforeRect.left, top: beforeRect.top, width: beforeRect.width },
              after: { left: afterRect.left, top: afterRect.top, width: afterRect.width },
              leftDiff: afterRect.left - beforeRect.left,
              topDiff: afterRect.top - beforeRect.top
            });
          }
        } else if (beforeState[key] !== afterState[key]) {
          console.log(`🔄 ${key} 变化:`, {
            before: beforeState[key],
            after: afterState[key]
          });
        }
      });
      
      // 检查是否发生了左移
      const leftShift = afterState.getBoundingClientRect.left - beforeState.getBoundingClientRect.left;
      if (leftShift < -5) { // 左移超过5px
        console.log('🚨 检测到标题框左移:', leftShift + 'px');
        
        // 尝试修复
        console.log('🔧 尝试修复位置...');
        
        // 检查是否是对齐方式问题
        if (beforeState.textAlign !== afterState.textAlign) {
          console.log('修复对齐方式:', beforeState.textAlign);
          titleElement.style.textAlign = beforeState.textAlign;
        }
        
        // 检查是否是宽度问题
        if (beforeState.width !== afterState.width) {
          console.log('修复宽度设置:', beforeState.width);
          titleElement.style.width = beforeState.width;
          titleElement.style.maxWidth = beforeState.maxWidth;
          titleElement.style.minWidth = beforeState.minWidth;
        }
        
        // 检查是否是margin问题
        if (beforeState.marginLeft !== afterState.marginLeft || beforeState.marginRight !== afterState.marginRight) {
          console.log('修复margin设置');
          titleElement.style.marginLeft = beforeState.marginLeft;
          titleElement.style.marginRight = beforeState.marginRight;
        }
        
        setTimeout(() => {
          const fixedState = titleElement.getBoundingClientRect();
          const fixedLeftShift = fixedState.left - beforeState.getBoundingClientRect.left;
          console.log('修复后位置偏移:', fixedLeftShift + 'px');
          
          if (Math.abs(fixedLeftShift) < 5) {
            console.log('✅ 位置修复成功');
          } else {
            console.log('❌ 位置修复失败，可能需要其他方案');
          }
        }, 100);
      }
    }, 50);
    
    return result;
  };
  
  console.log('✅ 位置偏移监控已启动，请现在进行样式编辑...');
}

// 修复标题框位置偏移问题
function fixTitlePositionShift() {
  console.log('🔧 修复标题框位置偏移问题');
  
  // 保存原始的applyTitleBarStyleToElement函数
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  // 创建修复版本
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🛡️ 增强版样式应用 - 保护位置不偏移');
    
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    const titleElement = sectionElement?.querySelector('.content-title, .section-title-bar');
    
    if (!titleElement) {
      return originalApply.call(this, section);
    }
    
    // 保存位置相关的样式
    const savedStyles = {
      textAlign: window.getComputedStyle(titleElement).textAlign,
      width: titleElement.style.width,
      maxWidth: titleElement.style.maxWidth,
      minWidth: titleElement.style.minWidth,
      marginLeft: titleElement.style.marginLeft,
      marginRight: titleElement.style.marginRight,
      paddingLeft: titleElement.style.paddingLeft,
      titleBarWidth: section.titleBarWidth, // 保存滑块设置的宽度
      titleAlign: section.titleAlign // 保存对齐设置
    };
    
    console.log('保存的位置样式:', savedStyles);
    
    // 调用原始函数
    const result = originalApply.call(this, section);
    
    // 强制恢复位置相关样式
    setTimeout(() => {
      console.log('🔄 强制恢复位置样式...');
      
      // 恢复对齐方式
      if (savedStyles.titleAlign) {
        titleElement.style.textAlign = savedStyles.titleAlign;
      } else if (savedStyles.textAlign && savedStyles.textAlign !== 'start') {
        titleElement.style.textAlign = savedStyles.textAlign;
      }
      
      // 恢复宽度设置（优先使用滑块设置）
      if (savedStyles.titleBarWidth && savedStyles.titleBarWidth > 0) {
        titleElement.style.width = savedStyles.titleBarWidth + 'px';
        titleElement.style.maxWidth = savedStyles.titleBarWidth + 'px';
        titleElement.style.minWidth = savedStyles.titleBarWidth + 'px';
        section.titleBarWidth = savedStyles.titleBarWidth; // 确保数据不丢失
      } else if (savedStyles.width) {
        titleElement.style.width = savedStyles.width;
        titleElement.style.maxWidth = savedStyles.maxWidth;
        titleElement.style.minWidth = savedStyles.minWidth;
      }
      
      // 恢复margin设置
      if (savedStyles.marginLeft) titleElement.style.marginLeft = savedStyles.marginLeft;
      if (savedStyles.marginRight) titleElement.style.marginRight = savedStyles.marginRight;
      if (savedStyles.paddingLeft) titleElement.style.paddingLeft = savedStyles.paddingLeft;
      
      console.log('✅ 位置样式恢复完成');
    }, 10);
    
    return result;
  };
  
  console.log('✅ 标题框位置偏移修复已应用');
}

// 暴露到全局
window.debugTitlePositionShift = debugTitlePositionShift;
window.fixTitlePositionShift = fixTitlePositionShift;

// 自动应用修复
fixTitlePositionShift();

// 修复版：调试标题框位置偏移问题
function debugTitlePositionShiftFixed(sectionId) {
  console.log('🔍 调试标题框位置偏移问题 (修复版)');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到section元素');
    return;
  }
  
  // 查找各种可能的标题元素
  const titleElements = {
    contentTitle: sectionElement.querySelector('.content-title'),
    sectionTitleBar: sectionElement.querySelector('.section-title-bar'),
    heroTitle: sectionElement.querySelector('.hero-title'),
    heroSubtitle: sectionElement.querySelector('.hero-subtitle')
  };
  
  console.log('找到的标题元素:', titleElements);
  
  // 找到第一个存在的标题元素
  let titleElement = null;
  let titleType = '';
  
  for (const [type, element] of Object.entries(titleElements)) {
    if (element) {
      titleElement = element;
      titleType = type;
      break;
    }
  }
  
  if (!titleElement) {
    console.log('❌ 未找到任何标题元素');
    console.log('区域HTML结构:', sectionElement.innerHTML.substring(0, 200) + '...');
    return;
  }
  
  console.log('✅ 使用标题元素:', titleType, titleElement);
  
  // 记录样式编辑前的状态
  console.log('--- 样式编辑前的状态 ---');
  const beforeState = {
    elementType: titleType,
    textAlign: window.getComputedStyle(titleElement).textAlign,
    width: titleElement.style.width,
    maxWidth: titleElement.style.maxWidth,
    minWidth: titleElement.style.minWidth,
    position: window.getComputedStyle(titleElement).position,
    left: window.getComputedStyle(titleElement).left,
    right: window.getComputedStyle(titleElement).right,
    margin: window.getComputedStyle(titleElement).margin,
    marginLeft: window.getComputedStyle(titleElement).marginLeft,
    marginRight: window.getComputedStyle(titleElement).marginRight,
    paddingLeft: window.getComputedStyle(titleElement).paddingLeft,
    paddingRight: window.getComputedStyle(titleElement).paddingRight,
    display: window.getComputedStyle(titleElement).display,
    offsetLeft: titleElement.offsetLeft,
    offsetTop: titleElement.offsetTop,
    boundingRect: titleElement.getBoundingClientRect()
  };
  
  console.log('样式编辑前状态:', beforeState);
  
  // 保存原始的applyTitleBarStyleToElement函数
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  // 创建监控版本
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🎯 监控样式应用过程...');
    
    // 调用原始函数
    const result = originalApply.call(this, section);
    
    // 应用后检查
    setTimeout(() => {
      console.log('--- 样式应用后状态 ---');
      const afterState = {
        elementType: titleType,
        textAlign: window.getComputedStyle(titleElement).textAlign,
        width: titleElement.style.width,
        maxWidth: titleElement.style.maxWidth,
        minWidth: titleElement.style.minWidth,
        position: window.getComputedStyle(titleElement).position,
        left: window.getComputedStyle(titleElement).left,
        right: window.getComputedStyle(titleElement).right,
        margin: window.getComputedStyle(titleElement).margin,
        marginLeft: window.getComputedStyle(titleElement).marginLeft,
        marginRight: window.getComputedStyle(titleElement).marginRight,
        paddingLeft: window.getComputedStyle(titleElement).paddingLeft,
        paddingRight: window.getComputedStyle(titleElement).paddingRight,
        display: window.getComputedStyle(titleElement).display,
        offsetLeft: titleElement.offsetLeft,
        offsetTop: titleElement.offsetTop,
        boundingRect: titleElement.getBoundingClientRect()
      };
      
      console.log('样式应用后状态:', afterState);
      
      // 比较位置变化
      const leftShift = afterState.boundingRect.left - beforeState.boundingRect.left;
      const topShift = afterState.boundingRect.top - beforeState.boundingRect.top;
      
      console.log('--- 位置变化分析 ---');
      console.log('水平偏移:', leftShift + 'px');
      console.log('垂直偏移:', topShift + 'px');
      
      if (Math.abs(leftShift) > 5 || Math.abs(topShift) > 5) {
        console.log('🚨 检测到显著位置偏移!');
        
        // 分析具体变化
        Object.keys(beforeState).forEach(key => {
          if (key !== 'boundingRect' && beforeState[key] !== afterState[key]) {
            console.log(`🔄 ${key} 变化:`, {
              before: beforeState[key],
              after: afterState[key]
            });
          }
        });
        
        // 尝试修复
        console.log('🔧 尝试修复位置偏移...');
        
        // 恢复关键样式
        if (beforeState.textAlign !== afterState.textAlign) {
          titleElement.style.textAlign = beforeState.textAlign;
          console.log('修复对齐方式:', beforeState.textAlign);
        }
        
        if (beforeState.width !== afterState.width && beforeState.width) {
          titleElement.style.width = beforeState.width;
          titleElement.style.maxWidth = beforeState.maxWidth;
          titleElement.style.minWidth = beforeState.minWidth;
          console.log('修复宽度设置:', beforeState.width);
        }
        
        setTimeout(() => {
          const fixedRect = titleElement.getBoundingClientRect();
          const fixedLeftShift = fixedRect.left - beforeState.boundingRect.left;
          const fixedTopShift = fixedRect.top - beforeState.boundingRect.top;
          
          console.log('修复后偏移:', {
            水平: fixedLeftShift + 'px',
            垂直: fixedTopShift + 'px'
          });
          
          if (Math.abs(fixedLeftShift) < 5 && Math.abs(fixedTopShift) < 5) {
            console.log('✅ 位置修复成功');
          } else {
            console.log('❌ 位置修复不完全，可能需要其他方案');
          }
        }, 100);
      } else {
        console.log('✅ 位置保持稳定，无需修复');
      }
    }, 50);
    
    return result;
  };
  
  console.log('✅ 位置偏移监控已启动');
  console.log('请现在点击标题样式编辑按钮进行测试...');
}

// 快速检查所有区域的标题元素
function checkAllTitleElements() {
  console.log('🔍 检查所有区域的标题元素');
  
  contentSections.forEach(section => {
    console.log(`--- 区域: ${section.id} (${section.type}) ---`);
    
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    if (!sectionElement) {
      console.log('❌ 未找到section元素');
      return;
    }
    
    const titleElements = {
      contentTitle: sectionElement.querySelector('.content-title'),
      sectionTitleBar: sectionElement.querySelector('.section-title-bar'),
      heroTitle: sectionElement.querySelector('.hero-title'),
      heroSubtitle: sectionElement.querySelector('.hero-subtitle')
    };
    
    const foundElements = Object.entries(titleElements)
      .filter(([type, element]) => element)
      .map(([type, element]) => ({
        type,
        text: element.textContent?.substring(0, 30) + '...',
        width: element.style.width || 'auto',
        textAlign: window.getComputedStyle(element).textAlign
      }));
    
    if (foundElements.length > 0) {
      console.log('✅ 找到标题元素:', foundElements);
    } else {
      console.log('❌ 未找到标题元素');
      console.log('HTML结构预览:', sectionElement.innerHTML.substring(0, 150) + '...');
    }
  });
}

// 暴露到全局
window.debugTitlePositionShiftFixed = debugTitlePositionShiftFixed;
window.checkAllTitleElements = checkAllTitleElements;

// 调试标题框宽度数据与视觉不一致问题
function debugTitleWidthInconsistency(sectionId) {
  console.log('🔍 调试标题框宽度数据与视觉不一致问题');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到section元素');
    return;
  }
  
  // 查找标题元素
  const titleElement = sectionElement.querySelector('.content-title, .section-title-bar, .hero-title');
  if (!titleElement) {
    console.log('❌ 未找到标题元素');
    return;
  }
  
  console.log('✅ 找到标题元素:', titleElement.className);
  
  // 检查当前状态
  function checkCurrentState(label) {
    console.log(`--- ${label} ---`);
    console.log('section.titleBarWidth:', section.titleBarWidth);
    console.log('DOM style.width:', titleElement.style.width);
    console.log('DOM style.maxWidth:', titleElement.style.maxWidth);
    console.log('DOM style.minWidth:', titleElement.style.minWidth);
    console.log('computed width:', window.getComputedStyle(titleElement).width);
    console.log('offsetWidth:', titleElement.offsetWidth);
    
    // 检查滑块显示值
    const valueElement = document.getElementById(`titleBarWidthValue-${sectionId}`);
    if (valueElement) {
      console.log('滑块显示值:', valueElement.textContent);
    }
    
    return {
      sectionData: section.titleBarWidth,
      domWidth: titleElement.style.width,
      computedWidth: window.getComputedStyle(titleElement).width,
      offsetWidth: titleElement.offsetWidth,
      sliderDisplay: valueElement ? valueElement.textContent : '未找到'
    };
  }
  
  // 检查初始状态
  const initialState = checkCurrentState('初始状态');
  
  // 监控样式编辑的影响
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🎯 监控样式编辑对宽度的影响...');
    
    // 样式应用前检查
    const beforeState = checkCurrentState('样式应用前');
    
    // 调用原始函数
    const result = originalApply.call(this, section);
    
    // 样式应用后检查
    setTimeout(() => {
      const afterState = checkCurrentState('样式应用后');
      
      // 分析数据不一致问题
      console.log('--- 数据一致性分析 ---');
      
      const issues = [];
      
      // 检查section数据是否保持
      if (beforeState.sectionData !== afterState.sectionData) {
        issues.push(`section.titleBarWidth 被改变: ${beforeState.sectionData} → ${afterState.sectionData}`);
      }
      
      // 检查DOM宽度是否正确应用
      const expectedWidth = section.titleBarWidth + 'px';
      if (afterState.domWidth !== expectedWidth) {
        issues.push(`DOM宽度不匹配: 期望 ${expectedWidth}, 实际 ${afterState.domWidth}`);
      }
      
      // 检查计算宽度
      if (parseInt(afterState.computedWidth) !== section.titleBarWidth) {
        issues.push(`计算宽度不匹配: 期望 ${section.titleBarWidth}px, 实际 ${afterState.computedWidth}`);
      }
      
      if (issues.length > 0) {
        console.log('🚨 发现数据不一致问题:');
        issues.forEach(issue => console.log('  - ' + issue));
        
        // 强制修复
        console.log('🔧 强制修复数据不一致...');
        
        const correctWidth = section.titleBarWidth || 400;
        console.log('使用正确宽度:', correctWidth + 'px');
        
        titleElement.style.width = correctWidth + 'px';
        titleElement.style.maxWidth = correctWidth + 'px';
        titleElement.style.minWidth = correctWidth + 'px';
        
        // 更新滑块显示
        const valueElement = document.getElementById(`titleBarWidthValue-${sectionId}`);
        if (valueElement) {
          valueElement.textContent = correctWidth + 'px';
        }
        
        // 更新滑块值
        const sliderElement = document.querySelector(`input[onchange*="updateTitleBarWidth('${sectionId}'"]`);
        if (sliderElement) {
          sliderElement.value = correctWidth;
        }
        
        setTimeout(() => {
          const fixedState = checkCurrentState('修复后');
          console.log('✅ 修复完成');
        }, 100);
      } else {
        console.log('✅ 数据一致性正常');
      }
    }, 50);
    
    return result;
  };
  
  console.log('✅ 宽度一致性监控已启动');
  console.log('请设置一个测试宽度（如333px），然后点击标题样式编辑...');
}

// 强制修复所有标题框的宽度一致性
function forceFixAllTitleWidths() {
  console.log('🔧 强制修复所有标题框宽度一致性');
  
  contentSections.forEach(section => {
    if (section.titleBarWidth && section.titleBarWidth > 0) {
      const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
      if (!sectionElement) return;
      
      const titleElements = sectionElement.querySelectorAll('.content-title, .section-title-bar, .hero-title');
      
      titleElements.forEach(titleElement => {
        const currentDOMWidth = titleElement.style.width;
        const expectedWidth = section.titleBarWidth + 'px';
        
        if (currentDOMWidth !== expectedWidth) {
          console.log(`修复区域 ${section.id}: ${currentDOMWidth} → ${expectedWidth}`);
          
          titleElement.style.width = expectedWidth;
          titleElement.style.maxWidth = expectedWidth;
          titleElement.style.minWidth = expectedWidth;
        }
      });
      
      // 同步滑块显示
      const valueElement = document.getElementById(`titleBarWidthValue-${section.id}`);
      if (valueElement) {
        valueElement.textContent = section.titleBarWidth + 'px';
      }
      
      const sliderElement = document.querySelector(`input[onchange*="updateTitleBarWidth('${section.id}'"]`);
      if (sliderElement) {
        sliderElement.value = section.titleBarWidth;
      }
    }
  });
  
  console.log('✅ 所有标题框宽度一致性修复完成');
}

// 测试宽度设置和保持
function testTitleWidthPersistence(sectionId, testWidth = 333) {
  console.log('🧪 测试标题框宽度设置和保持');
  console.log(`设置测试宽度: ${testWidth}px`);
  
  // 1. 设置测试宽度
  updateTitleBarWidth(sectionId, testWidth);
  updateTitleBarWidthRealTime(sectionId, testWidth);
  
  setTimeout(() => {
    // 2. 检查设置是否生效
    const section = contentSections.find(s => s.id === sectionId);
    const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
    
    console.log('设置后检查:');
    console.log('  section.titleBarWidth:', section?.titleBarWidth);
    console.log('  DOM width:', titleElement?.style.width);
    console.log('  visual width:', titleElement?.offsetWidth);
    
    if (section?.titleBarWidth === testWidth && titleElement?.style.width === testWidth + 'px') {
      console.log('✅ 宽度设置成功');
      
      // 3. 启动样式编辑监控
      debugTitleWidthInconsistency(sectionId);
      
      console.log('现在请点击标题样式编辑按钮测试...');
    } else {
      console.log('❌ 宽度设置失败');
    }
  }, 500);
}

// 暴露到全局
window.debugTitleWidthInconsistency = debugTitleWidthInconsistency;
window.forceFixAllTitleWidths = forceFixAllTitleWidths;
window.testTitleWidthPersistence = testTitleWidthPersistence;

// 专门调试装饰样式标题框的宽度问题
function debugDecoratedTitleWidth(sectionId) {
  console.log('🎨 调试装饰样式标题框宽度问题');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.log('❌ 未找到section元素');
    return;
  }
  
  // 查找装饰样式的标题元素（通常是.content-title或.section-title-bar）
  const titleElement = sectionElement.querySelector('.content-title, .section-title-bar');
  if (!titleElement) {
    console.log('❌ 未找到装饰标题元素');
    console.log('区域HTML:', sectionElement.innerHTML.substring(0, 200));
    return;
  }
  
  console.log('✅ 找到装饰标题元素:', titleElement.className);
  console.log('当前标题文本:', titleElement.textContent);
  
  // 检查是否已经有装饰样式
  const hasDecorations = titleElement.style.background || 
                        titleElement.style.border || 
                        titleElement.style.boxShadow ||
                        titleElement.classList.contains('styled');
  
  console.log('是否有装饰样式:', hasDecorations);
  
  // 详细状态检查函数
  function checkDetailedState(label) {
    console.log(`--- ${label} ---`);
    
    const state = {
      // 数据层
      sectionTitleBarWidth: section.titleBarWidth,
      sectionTitleBarStyle: section.titleBarStyle,
      
      // DOM层
      domWidth: titleElement.style.width,
      domMaxWidth: titleElement.style.maxWidth,
      domMinWidth: titleElement.style.minWidth,
      
      // 计算层
      computedWidth: window.getComputedStyle(titleElement).width,
      offsetWidth: titleElement.offsetWidth,
      clientWidth: titleElement.clientWidth,
      
      // 装饰样式
      background: titleElement.style.background,
      border: titleElement.style.border,
      padding: titleElement.style.padding,
      
      // 控件状态
      sliderValue: document.querySelector(`input[onchange*="updateTitleBarWidth('${sectionId}'"]`)?.value,
      sliderDisplay: document.getElementById(`titleBarWidthValue-${sectionId}`)?.textContent
    };
    
    console.log('详细状态:', state);
    return state;
  }
  
  // 记录初始状态
  const initialState = checkDetailedState('初始状态');
  
  // 监控装饰样式编辑
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  window.applyTitleBarStyleToElement = function(targetSection) {
    if (targetSection.id !== sectionId) {
      return originalApply.call(this, targetSection);
    }
    
    console.log('🎯 监控装饰样式标题的样式应用...');
    
    // 应用前状态
    const beforeState = checkDetailedState('装饰样式应用前');
    
    // 保存用户设置的宽度
    const userSetWidth = section.titleBarWidth;
    console.log('保存用户设置的宽度:', userSetWidth);
    
    // 调用原始样式应用函数
    const result = originalApply.call(this, targetSection);
    
    // 应用后立即检查和修复
    setTimeout(() => {
      const afterState = checkDetailedState('装饰样式应用后');
      
      // 检查宽度是否被重置
      const widthWasReset = userSetWidth && 
                           userSetWidth > 0 && 
                           (titleElement.style.width !== userSetWidth + 'px' || 
                            parseInt(afterState.computedWidth) !== userSetWidth);
      
      if (widthWasReset) {
        console.log('🚨 检测到装饰样式标题宽度被重置!');
        console.log(`用户设置: ${userSetWidth}px`);
        console.log(`当前DOM: ${titleElement.style.width}`);
        console.log(`当前计算: ${afterState.computedWidth}`);
        
        // 强制恢复用户设置的宽度
        console.log('🔧 强制恢复装饰样式标题宽度...');
        
        titleElement.style.width = userSetWidth + 'px';
        titleElement.style.maxWidth = userSetWidth + 'px';
        titleElement.style.minWidth = userSetWidth + 'px';
        
        // 确保section数据不被覆盖
        section.titleBarWidth = userSetWidth;
        
        // 同步滑块显示
        const sliderElement = document.querySelector(`input[onchange*="updateTitleBarWidth('${sectionId}'"]`);
        if (sliderElement) {
          sliderElement.value = userSetWidth;
        }
        
        const valueElement = document.getElementById(`titleBarWidthValue-${sectionId}`);
        if (valueElement) {
          valueElement.textContent = userSetWidth + 'px';
        }
        
        console.log('✅ 装饰样式标题宽度已强制恢复');
        
        // 验证修复效果
        setTimeout(() => {
          const fixedState = checkDetailedState('修复后验证');
          
          const isFixed = titleElement.style.width === userSetWidth + 'px' &&
                         parseInt(window.getComputedStyle(titleElement).width) === userSetWidth;
          
          if (isFixed) {
            console.log('✅ 装饰样式标题宽度修复成功');
          } else {
            console.log('❌ 装饰样式标题宽度修复失败，可能需要更深入的修复');
          }
        }, 100);
        
      } else {
        console.log('✅ 装饰样式标题宽度保持正常');
      }
    }, 10);
    
    return result;
  };
  
  console.log('✅ 装饰样式标题宽度监控已启动');
  console.log('请现在：');
  console.log('1. 设置一个测试宽度（如333px）');
  console.log('2. 点击标题样式编辑按钮');
  console.log('3. 选择任意装饰样式');
}

// 快速测试装饰样式标题宽度
function testDecoratedTitleWidth(sectionId, testWidth = 333) {
  console.log('🧪 测试装饰样式标题宽度保持');
  console.log(`区域: ${sectionId}, 测试宽度: ${testWidth}px`);
  
  // 1. 设置测试宽度
  updateTitleBarWidth(sectionId, testWidth);
  updateTitleBarWidthRealTime(sectionId, testWidth);
  
  setTimeout(() => {
    // 2. 启动监控
    debugDecoratedTitleWidth(sectionId);
    
    console.log('📋 测试步骤:');
    console.log('1. ✅ 已设置测试宽度为 ' + testWidth + 'px');
    console.log('2. 🎨 现在点击标题样式编辑按钮');
    console.log('3. 🎯 选择任意装饰样式（如渐变、边框等）');
    console.log('4. 👀 观察宽度是否保持为 ' + testWidth + 'px');
  }, 500);
}

// 修复所有装饰样式标题的宽度问题
function fixAllDecoratedTitleWidths() {
  console.log('🔧 修复所有装饰样式标题的宽度问题');
  
  // 重写applyTitleBarStyleToElement函数，加入宽度保护
  const originalApply = window.applyTitleBarStyleToElement || applyTitleBarStyleToElement;
  
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🛡️ 保护装饰样式标题宽度...');
    
    // 保存用户设置的宽度
    const userSetWidth = section.titleBarWidth;
    
    // 调用原始函数
    const result = originalApply.call(this, section);
    
    // 如果用户设置了宽度，强制应用
    if (userSetWidth && userSetWidth > 0) {
      const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
      const titleElement = sectionElement?.querySelector('.content-title, .section-title-bar');
      
      if (titleElement) {
        titleElement.style.width = userSetWidth + 'px';
        titleElement.style.maxWidth = userSetWidth + 'px';
        titleElement.style.minWidth = userSetWidth + 'px';
        
        // 确保section数据不被覆盖
        section.titleBarWidth = userSetWidth;
      }
    }
    
    return result;
  };
  
  console.log('✅ 装饰样式标题宽度保护已全局启用');
}

// 暴露到全局
window.debugDecoratedTitleWidth = debugDecoratedTitleWidth;
window.testDecoratedTitleWidth = testDecoratedTitleWidth;
window.fixAllDecoratedTitleWidths = fixAllDecoratedTitleWidths;

// 自动启用保护
fixAllDecoratedTitleWidths();

// 深度诊断标题框宽度和样式保存问题
function deepDiagnoseTitleIssues(sectionId) {
  console.log('🔬 深度诊断标题框宽度和样式保存问题');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  console.log('--- 完整数据结构分析 ---');
  console.log('section完整数据:', JSON.stringify(section, null, 2));
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  const titleElement = sectionElement?.querySelector('.content-title, .section-title-bar');
  
  if (!titleElement) {
    console.log('❌ 未找到标题元素');
    return;
  }
  
  // 深度检查所有相关函数
  console.log('--- 函数检查 ---');
  console.log('updateTitleBarWidth存在:', typeof updateTitleBarWidth);
  console.log('updateTitleBarWidthRealTime存在:', typeof updateTitleBarWidthRealTime);
  console.log('applyTitleBarStyleToElement存在:', typeof applyTitleBarStyleToElement);
  console.log('renderContent存在:', typeof renderContent);
  
  // 检查是否有多个版本的函数
  console.log('window上的函数:', {
    updateTitleBarWidth: typeof window.updateTitleBarWidth,
    applyTitleBarStyleToElement: typeof window.applyTitleBarStyleToElement
  });
  
  // 监控所有可能影响宽度的函数调用
  const originalFunctions = {};
  
  // 监控updateTitleBarWidth
  if (typeof updateTitleBarWidth === 'function') {
    originalFunctions.updateTitleBarWidth = updateTitleBarWidth;
    window.updateTitleBarWidth = function(sId, width) {
      console.log('📞 updateTitleBarWidth被调用:', { sId, width });
      const result = originalFunctions.updateTitleBarWidth.call(this, sId, width);
      
      if (sId === sectionId) {
        setTimeout(() => {
          const updatedSection = contentSections.find(s => s.id === sId);
          console.log('updateTitleBarWidth后section数据:', updatedSection?.titleBarWidth);
          console.log('updateTitleBarWidth后DOM宽度:', titleElement.style.width);
        }, 50);
      }
      
      return result;
    };
  }
  
  // 监控updateTitleBarWidthRealTime
  if (typeof updateTitleBarWidthRealTime === 'function') {
    originalFunctions.updateTitleBarWidthRealTime = updateTitleBarWidthRealTime;
    window.updateTitleBarWidthRealTime = function(sId, width) {
      console.log('📞 updateTitleBarWidthRealTime被调用:', { sId, width });
      const result = originalFunctions.updateTitleBarWidthRealTime.call(this, sId, width);
      
      if (sId === sectionId) {
        setTimeout(() => {
          console.log('updateTitleBarWidthRealTime后DOM宽度:', titleElement.style.width);
        }, 50);
      }
      
      return result;
    };
  }
  
  // 监控applyTitleBarStyleToElement
  if (typeof applyTitleBarStyleToElement === 'function') {
    originalFunctions.applyTitleBarStyleToElement = applyTitleBarStyleToElement;
    window.applyTitleBarStyleToElement = function(targetSection) {
      console.log('📞 applyTitleBarStyleToElement被调用:', targetSection.id);
      
      if (targetSection.id === sectionId) {
        console.log('应用前section数据:', {
          titleBarWidth: targetSection.titleBarWidth,
          titleBarStyle: targetSection.titleBarStyle
        });
        console.log('应用前DOM宽度:', titleElement.style.width);
      }
      
      const result = originalFunctions.applyTitleBarStyleToElement.call(this, targetSection);
      
      if (targetSection.id === sectionId) {
        setTimeout(() => {
          console.log('应用后section数据:', {
            titleBarWidth: targetSection.titleBarWidth,
            titleBarStyle: targetSection.titleBarStyle
          });
          console.log('应用后DOM宽度:', titleElement.style.width);
        }, 50);
      }
      
      return result;
    };
  }
  
  // 监控renderContent
  if (typeof renderContent === 'function') {
    originalFunctions.renderContent = renderContent;
    window.renderContent = function() {
      console.log('📞 renderContent被调用 - 这可能会重置所有内容');
      
      const beforeSection = contentSections.find(s => s.id === sectionId);
      console.log('renderContent前section数据:', {
        titleBarWidth: beforeSection?.titleBarWidth,
        titleBarStyle: beforeSection?.titleBarStyle
      });
      
      const result = originalFunctions.renderContent.call(this);
      
      setTimeout(() => {
        const afterSection = contentSections.find(s => s.id === sectionId);
        const newTitleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        
        console.log('renderContent后section数据:', {
          titleBarWidth: afterSection?.titleBarWidth,
          titleBarStyle: afterSection?.titleBarStyle
        });
        console.log('renderContent后DOM宽度:', newTitleElement?.style.width);
      }, 100);
      
      return result;
    };
  }
  
  console.log('✅ 深度监控已启动');
  console.log('现在请：');
  console.log('1. 设置宽度为333px');
  console.log('2. 设置装饰样式');
  console.log('3. 进行任何操作（交换分区等）');
  console.log('4. 观察控制台输出找出问题根源');
}

// 强制修复宽度和样式保存机制
function forceFixTitleSaveIssues() {
  console.log('🔧 强制修复标题宽度和样式保存机制');
  
  // 1. 确保宽度设置函数正确工作
  if (typeof updateTitleBarWidth === 'function') {
    const originalUpdateWidth = updateTitleBarWidth;
    window.updateTitleBarWidth = function(sectionId, width) {
      console.log('🔧 强化updateTitleBarWidth:', sectionId, width);
      
      const section = contentSections.find(s => s.id === sectionId);
      if (section) {
        // 强制保存到section数据
        section.titleBarWidth = parseInt(width);
        console.log('强制保存到section.titleBarWidth:', section.titleBarWidth);
        
        // 强制应用到DOM
        const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        if (titleElement) {
          titleElement.style.width = width + 'px';
          titleElement.style.maxWidth = width + 'px';
          titleElement.style.minWidth = width + 'px';
          console.log('强制应用到DOM:', titleElement.style.width);
        }
      }
      
      return originalUpdateWidth.call(this, sectionId, width);
    };
  }
  
  // 2. 确保实时宽度更新正确工作
  if (typeof updateTitleBarWidthRealTime === 'function') {
    const originalUpdateRealTime = updateTitleBarWidthRealTime;
    window.updateTitleBarWidthRealTime = function(sectionId, width) {
      console.log('🔧 强化updateTitleBarWidthRealTime:', sectionId, width);
      
      const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
      if (titleElement) {
        titleElement.style.width = width + 'px';
        titleElement.style.maxWidth = width + 'px';
        titleElement.style.minWidth = width + 'px';
        console.log('强制实时应用到DOM:', titleElement.style.width);
      }
      
      return originalUpdateRealTime.call(this, sectionId, width);
    };
  }
  
  // 3. 修复样式应用函数，确保不覆盖用户设置
  if (typeof applyTitleBarStyleToElement === 'function') {
    const originalApplyStyle = applyTitleBarStyleToElement;
    window.applyTitleBarStyleToElement = function(section) {
      console.log('🔧 强化applyTitleBarStyleToElement:', section.id);
      
      // 保存用户的宽度设置
      const userWidth = section.titleBarWidth;
      const userStyle = section.titleBarStyle ? JSON.parse(JSON.stringify(section.titleBarStyle)) : null;
      
      console.log('保存用户设置:', { userWidth, userStyle });
      
      // 调用原始函数
      const result = originalApplyStyle.call(this, section);
      
      // 强制恢复用户设置
      setTimeout(() => {
        if (userWidth && userWidth > 0) {
          section.titleBarWidth = userWidth;
          const titleElement = document.querySelector(`[data-id="${section.id}"] .content-title, [data-id="${section.id}"] .section-title-bar`);
          if (titleElement) {
            titleElement.style.width = userWidth + 'px';
            titleElement.style.maxWidth = userWidth + 'px';
            titleElement.style.minWidth = userWidth + 'px';
            console.log('强制恢复宽度:', userWidth + 'px');
          }
        }
        
        if (userStyle) {
          section.titleBarStyle = userStyle;
          console.log('强制恢复样式:', userStyle);
        }
      }, 10);
      
      return result;
    };
  }
  
  // 4. 修复renderContent，确保重新渲染后保持设置
  if (typeof renderContent === 'function') {
    const originalRenderContent = renderContent;
    window.renderContent = function() {
      console.log('🔧 强化renderContent - 保护用户设置');
      
      // 保存所有section的用户设置
      const userSettings = {};
      contentSections.forEach(section => {
        if (section.titleBarWidth || section.titleBarStyle) {
          userSettings[section.id] = {
            titleBarWidth: section.titleBarWidth,
            titleBarStyle: section.titleBarStyle ? JSON.parse(JSON.stringify(section.titleBarStyle)) : null
          };
        }
      });
      
      console.log('保存的用户设置:', userSettings);
      
      // 调用原始renderContent
      const result = originalRenderContent.call(this);
      
      // 恢复用户设置
      setTimeout(() => {
        Object.keys(userSettings).forEach(sectionId => {
          const section = contentSections.find(s => s.id === sectionId);
          if (section) {
            const settings = userSettings[sectionId];
            
            if (settings.titleBarWidth) {
              section.titleBarWidth = settings.titleBarWidth;
              const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
              if (titleElement) {
                titleElement.style.width = settings.titleBarWidth + 'px';
                titleElement.style.maxWidth = settings.titleBarWidth + 'px';
                titleElement.style.minWidth = settings.titleBarWidth + 'px';
              }
            }
            
            if (settings.titleBarStyle) {
              section.titleBarStyle = settings.titleBarStyle;
            }
            
            console.log(`恢复${sectionId}的设置:`, settings);
          }
        });
      }, 100);
      
      return result;
    };
  }
  
  console.log('✅ 强制修复机制已启用');
  console.log('现在所有标题宽度和样式设置都会被强制保护');
}

// 暴露到全局
window.deepDiagnoseTitleIssues = deepDiagnoseTitleIssues;
window.forceFixTitleSaveIssues = forceFixTitleSaveIssues;

// 立即启用强制修复
forceFixTitleSaveIssues();

// 紧急修复：恢复正常的标题框宽度拖动功能
function emergencyFixTitleWidthDrag() {
  console.log('🚨 紧急修复标题框宽度拖动功能');
  
  // 1. 恢复原始的updateTitleBarWidth函数
  if (typeof updateTitleBarWidth === 'function') {
    // 查找原始函数（如果被包装了）
    let originalUpdateWidth = updateTitleBarWidth;
    
    // 重新定义一个简单有效的版本
    window.updateTitleBarWidth = function(sectionId, width) {
      console.log('✅ 正常更新标题框宽度:', sectionId, width + 'px');
      
      const section = contentSections.find(s => s.id === sectionId);
      if (!section) return;
      
      // 保存宽度到section数据
      section.titleBarWidth = parseInt(width);
      
      console.log('✅ 宽度已保存到section数据:', section.titleBarWidth);
    };
  }
  
  // 2. 恢复原始的updateTitleBarWidthRealTime函数
  if (typeof updateTitleBarWidthRealTime === 'function') {
    window.updateTitleBarWidthRealTime = function(sectionId, width) {
      console.log('✅ 实时更新标题框宽度:', sectionId, width + 'px');
      
      // 更新显示值
      const valueElement = document.getElementById(`titleBarWidthValue-${sectionId}`);
      if (valueElement) {
        valueElement.textContent = width + 'px';
      }
      
      // 实时应用宽度到DOM元素
      const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
      if (!sectionElement) return;
      
      const titleElements = sectionElement.querySelectorAll('.content-title, .section-title-bar');
      titleElements.forEach(element => {
        element.style.setProperty('width', width + 'px', 'important');
        element.style.setProperty('max-width', width + 'px', 'important');
        element.style.setProperty('min-width', width + 'px', 'important');
      });
      
      console.log('✅ 宽度已实时应用到DOM');
    };
  }
  
  // 3. 简化样式应用函数，只在必要时保护宽度
  if (typeof applyTitleBarStyleToElement === 'function') {
    // 保存真正的原始函数引用
    const trueOriginalApply = applyTitleBarStyleToElement.toString().includes('保存用户设置') ? 
      eval('(' + applyTitleBarStyleToElement.toString().replace(/console\.log.*?;/g, '') + ')') :
      applyTitleBarStyleToElement;
    
    window.applyTitleBarStyleToElement = function(section) {
      console.log('🎨 应用标题样式，保护用户宽度设置');
      
      // 保存用户的宽度设置
      const userWidth = section.titleBarWidth;
      
      // 调用原始样式应用
      const result = trueOriginalApply.call(this, section);
      
      // 只有当用户明确设置了宽度时才保护
      if (userWidth && userWidth > 0) {
        setTimeout(() => {
          const titleElement = document.querySelector(`[data-id="${section.id}"] .content-title, [data-id="${section.id}"] .section-title-bar`);
          if (titleElement) {
            titleElement.style.setProperty('width', userWidth + 'px', 'important');
            titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
            titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
          }
          
          // 确保section数据不被覆盖
          section.titleBarWidth = userWidth;
          
          console.log('🛡️ 保护用户宽度设置:', userWidth + 'px');
        }, 10);
      }
      
      return result;
    };
  }
  
  // 4. 清理可能的事件监听器冲突
  const sliders = document.querySelectorAll('input[title="标题框宽度"]');
  sliders.forEach(slider => {
    // 移除可能的重复事件监听器
    const newSlider = slider.cloneNode(true);
    slider.parentNode.replaceChild(newSlider, slider);
    
    console.log('🔧 清理滑块事件监听器:', newSlider);
  });
  
  console.log('✅ 紧急修复完成！');
  console.log('现在标题框宽度拖动应该可以正常工作了');
}

// 测试标题框宽度拖动是否正常
function testTitleWidthDragFixed(sectionId) {
  console.log('🧪 测试标题框宽度拖动修复效果');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  console.log('初始状态:');
  console.log('  section.titleBarWidth:', section.titleBarWidth);
  
  const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
  if (titleElement) {
    console.log('  DOM宽度:', titleElement.style.width);
  }
  
  // 测试设置不同宽度
  const testWidths = [300, 400, 500, 333];
  
  testWidths.forEach((testWidth, index) => {
    setTimeout(() => {
      console.log(`--- 测试宽度 ${index + 1}: ${testWidth}px ---`);
      
      // 模拟滑块拖动
      updateTitleBarWidthRealTime(sectionId, testWidth);
      updateTitleBarWidth(sectionId, testWidth);
      
      setTimeout(() => {
        const updatedSection = contentSections.find(s => s.id === sectionId);
        const updatedElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        
        console.log('设置后状态:');
        console.log('  section.titleBarWidth:', updatedSection?.titleBarWidth);
        console.log('  DOM宽度:', updatedElement?.style.width);
        console.log('  视觉宽度:', updatedElement?.offsetWidth);
        
        const success = updatedSection?.titleBarWidth === testWidth && 
                       updatedElement?.style.width === testWidth + 'px';
        
        console.log(success ? '✅ 宽度设置成功' : '❌ 宽度设置失败');
        
        if (index === testWidths.length - 1) {
          console.log('=== 标题框宽度拖动测试完成 ===');
          console.log('请手动测试滑块拖动是否正常工作');
        }
      }, 200);
    }, index * 1000);
  });
}

// 暴露到全局
window.emergencyFixTitleWidthDrag = emergencyFixTitleWidthDrag;
window.testTitleWidthDragFixed = testTitleWidthDragFixed;

// 立即执行紧急修复
emergencyFixTitleWidthDrag();

// 修复标题样式切换功能
function fixTitleStyleSwitching() {
  console.log('🎨 修复标题样式切换功能');
  
  // 1. 检查样式切换相关的函数是否正常
  console.log('--- 检查样式相关函数 ---');
  console.log('updateTitleBarStyle存在:', typeof updateTitleBarStyle);
  console.log('applyTitleBarStyleRealTime存在:', typeof applyTitleBarStyleRealTime);
  console.log('updateTitleBarPreview存在:', typeof updateTitleBarPreview);
  
  // 2. 确保updateTitleBarStyle函数正常工作
  if (typeof updateTitleBarStyle === 'function') {
    const originalUpdateStyle = updateTitleBarStyle;
    
    window.updateTitleBarStyle = function() {
      console.log('🎨 执行样式更新...');
      
      try {
        // 获取样式参数
        const styleType = document.getElementById('titleBarStyle')?.value;
        const primaryColor = document.getElementById('primaryColor')?.value;
        const secondaryColor = document.getElementById('secondaryColor')?.value;
        const textColor = document.getElementById('textColor')?.value;
        
        console.log('样式参数:', { styleType, primaryColor, secondaryColor, textColor });
        
        // 调用原始函数
        const result = originalUpdateStyle.call(this);
        
        console.log('✅ 样式更新完成');
        return result;
      } catch (error) {
        console.error('❌ 样式更新出错:', error);
      }
    };
  }
  
  // 3. 确保applyTitleBarStyleRealTime函数正常工作
  if (typeof applyTitleBarStyleRealTime === 'function') {
    const originalApplyRealTime = applyTitleBarStyleRealTime;
    
    window.applyTitleBarStyleRealTime = function(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, widthType, widthValue) {
      console.log('🎨 实时应用样式:', { styleType, primaryColor, secondaryColor, textColor });
      
      try {
        // 调用原始函数
        const result = originalApplyRealTime.call(this, styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, widthType, widthValue);
        
        console.log('✅ 实时样式应用完成');
        return result;
      } catch (error) {
        console.error('❌ 实时样式应用出错:', error);
      }
    };
  }
  
  // 4. 修复applyTitleBarStyleToElement，确保样式正确应用但保护宽度
  if (typeof applyTitleBarStyleToElement === 'function') {
    window.applyTitleBarStyleToElement = function(section) {
      console.log('🎨 应用样式到元素:', section.id);
      
      const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
      if (!sectionElement) {
        console.error('找不到section元素:', section.id);
        return;
      }
      
      const titleElement = sectionElement.querySelector('.content-title, .section-title-bar');
      if (!titleElement) {
        console.error('找不到标题元素');
        return;
      }
      
      if (!section.titleBarStyle) {
        console.log('没有样式设置，跳过');
        return;
      }
      
      const style = section.titleBarStyle;
      console.log('应用的样式:', style);
      
      // 保存用户的宽度设置
      const userWidth = section.titleBarWidth;
      
      // 应用基础样式
      if (style.fontSize && style.fontSize !== 26) {
        titleElement.style.fontSize = style.fontSize + 'px';
      }
      titleElement.style.color = style.textColor || '#000';
      
      if (style.padding && style.padding !== 10) {
        titleElement.style.padding = style.padding + 'px 24px';
      }
      
      titleElement.style.borderRadius = (style.borderRadius || 0) + 'px';
      
      // 清除之前的样式
      titleElement.style.background = 'none';
      titleElement.style.border = 'none';
      titleElement.style.textShadow = 'none';
      titleElement.style.boxShadow = 'none';
      
      // 应用装饰样式
      switch (style.type) {
        case 'default':
          // 默认样式，不添加任何装饰
          break;
          
        case 'gradient':
          titleElement.style.background = `linear-gradient(to right, ${style.primaryColor}, ${style.secondaryColor})`;
          break;
          
          
        case 'border-left':
          titleElement.style.borderLeft = `6px solid ${style.primaryColor}`;
          break;
          
        case 'border-bottom':
          titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
          break;
          
        case 'shadow':
          titleElement.style.textShadow = `2px 2px 4px ${style.primaryColor}`;
          break;
          
        case 'rounded':
          titleElement.style.background = style.primaryColor;
          titleElement.style.borderRadius = '20px';
          break;
          
        default:
          console.log('未知样式类型:', style.type);
      }
      
      // 保护用户的宽度设置
      if (userWidth && userWidth > 0) {
        titleElement.style.setProperty('width', userWidth + 'px', 'important');
        titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
        titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
        console.log('🛡️ 保护用户宽度:', userWidth + 'px');
      }
      
      console.log('✅ 样式应用到元素完成');
    };
  }
  
  console.log('✅ 标题样式切换功能修复完成');
}

// 测试样式切换功能
function testTitleStyleSwitching(sectionId) {
  console.log('🧪 测试标题样式切换功能');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  // 测试不同样式
  const testStyles = [
    { type: 'gradient', primaryColor: '#667eea', secondaryColor: '#764ba2', textColor: '#ffffff' },
    { type: 'border-left', primaryColor: '#51cf66', secondaryColor: '#51cf66', textColor: '#000000' },
    { type: 'shadow', primaryColor: '#ffd93d', secondaryColor: '#ffd93d', textColor: '#000000' },
    { type: 'default', primaryColor: '#000000', secondaryColor: '#000000', textColor: '#000000' }
  ];
  
  testStyles.forEach((testStyle, index) => {
    setTimeout(() => {
      console.log(`--- 测试样式 ${index + 1}: ${testStyle.type} ---`);
      
      // 设置样式到section
      section.titleBarStyle = {
        type: testStyle.type,
        primaryColor: testStyle.primaryColor,
        secondaryColor: testStyle.secondaryColor,
        textColor: testStyle.textColor,
        borderRadius: 5,
        padding: 10,
        fontSize: 26
      };
      
      // 应用样式
      applyTitleBarStyleToElement(section);
      
      setTimeout(() => {
        const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        if (titleElement) {
          console.log('应用后样式:', {
            background: titleElement.style.background,
            border: titleElement.style.border,
            textShadow: titleElement.style.textShadow,
            color: titleElement.style.color
          });
        }
        
        console.log('✅ 样式测试完成:', testStyle.type);
        
        if (index === testStyles.length - 1) {
          console.log('=== 样式切换测试完成 ===');
          console.log('请手动测试样式编辑界面是否正常工作');
        }
      }, 200);
    }, index * 1500);
  });
}

// 检查样式编辑界面是否正常
function checkStyleEditor() {
  console.log('🔍 检查样式编辑界面');
  
  // 检查样式编辑相关的DOM元素
  const styleElements = {
    titleBarStyle: document.getElementById('titleBarStyle'),
    primaryColor: document.getElementById('primaryColor'),
    secondaryColor: document.getElementById('secondaryColor'),
    textColor: document.getElementById('textColor'),
    borderRadius: document.getElementById('borderRadius'),
    padding: document.getElementById('padding'),
    fontSize: document.getElementById('fontSize')
  };
  
  console.log('样式编辑元素检查:', styleElements);
  
  // 检查是否有样式编辑面板
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  console.log('样式编辑面板存在:', !!editorPanel);
  
  if (editorPanel) {
    const sectionId = editorPanel.getAttribute('data-section-id');
    console.log('当前编辑的区域:', sectionId);
  }
  
  return styleElements;
}

// 暴露到全局
window.fixTitleStyleSwitching = fixTitleStyleSwitching;
window.testTitleStyleSwitching = testTitleStyleSwitching;
window.checkStyleEditor = checkStyleEditor;

// 立即修复样式切换功能
fixTitleStyleSwitching();

// 修复所有样式类型在画布上的显示
function fixAllTitleStylesOnCanvas() {
  console.log('🎨 修复所有样式类型在画布上的显示');
  
  // 重新定义applyTitleBarStyleToElement函数，支持所有样式类型
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🎨 应用完整样式到画布元素:', section.id);
    
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    if (!sectionElement) {
      console.error('找不到section元素:', section.id);
      return;
    }
    
    const titleElement = sectionElement.querySelector('.content-title, .section-title-bar');
    if (!titleElement) {
      console.error('找不到标题元素');
      return;
    }
    
    if (!section.titleBarStyle) {
      console.log('没有样式设置，跳过');
      return;
    }
    
    const style = section.titleBarStyle;
    console.log('应用的完整样式:', style);
    
    // 保存用户的宽度设置
    const userWidth = section.titleBarWidth;
    
    // 应用基础样式
    if (style.fontSize && style.fontSize !== 26) {
      titleElement.style.fontSize = style.fontSize + 'px';
    }
    titleElement.style.color = style.textColor || '#000';
    
    if (style.padding && style.padding !== 10) {
      titleElement.style.padding = style.padding + 'px 24px';
    }
    
    titleElement.style.borderRadius = (style.borderRadius || 0) + 'px';
    
    // 清除所有之前的样式
    titleElement.style.background = 'none';
    titleElement.style.border = 'none';
    titleElement.style.textShadow = 'none';
    titleElement.style.boxShadow = 'none';
    titleElement.style.textDecoration = 'none';
    titleElement.style.position = 'relative';
    
    // 清除CSS变量和伪元素相关样式
    titleElement.style.removeProperty('--arrow-left');
    titleElement.style.removeProperty('--arrow-right');
    titleElement.style.removeProperty('--arrow-both');
    titleElement.style.removeProperty('--underline-fancy');
    
    // 移除可能的类名
    
    // 应用完整的装饰样式
    switch (style.type) {
      case 'default':
        console.log('应用默认样式');
        // 默认样式，不添加任何装饰
        break;
        
      case 'gradient':
        console.log('应用渐变样式');
        titleElement.style.background = `linear-gradient(to right, ${style.primaryColor}, ${style.secondaryColor})`;
        break;
        
        
      case 'border-left':
        console.log('应用左边框样式');
        titleElement.style.borderLeft = `6px solid ${style.primaryColor}`;
        break;
        
      case 'border-bottom':
        console.log('应用下边框样式');
        titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
        break;
        
      case 'shadow':
        console.log('应用阴影样式');
        titleElement.style.textShadow = `2px 2px 4px ${style.primaryColor}`;
        break;
        
      case 'rounded':
        console.log('应用圆角样式');
        titleElement.style.background = style.primaryColor;
        titleElement.style.borderRadius = '20px';
        break;
        
      case 'border-dashed':
        console.log('应用虚线边框样式');
        titleElement.style.border = `2px dashed ${style.primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'border-dotted':
        console.log('应用点线边框样式');
        titleElement.style.border = `2px dotted ${style.primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'underline-fancy':
        console.log('应用花式下划线样式');
        titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
        titleElement.style.borderBottomStyle = 'double';
        break;
        
      case 'pattern':
        console.log('应用图案样式');
        titleElement.style.background = `repeating-linear-gradient(45deg, ${style.primaryColor}, ${style.primaryColor} 10px, ${style.secondaryColor} 10px, ${style.secondaryColor} 20px)`;
        break;
        
      case 'arrow-left':
        console.log('应用左箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.style.position = 'relative';
        titleElement.style.marginLeft = '20px';
        titleElement.classList.add('arrow-left');
        // 使用CSS变量来支持伪元素
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-right':
        console.log('应用右箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.style.position = 'relative';
        titleElement.style.marginRight = '20px';
        titleElement.classList.add('arrow-right');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-both':
        console.log('应用双箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.style.position = 'relative';
        titleElement.style.margin = '0 20px';
        titleElement.classList.add('arrow-both');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
        
      default:
        console.log('未知样式类型，应用默认样式:', style.type);
        break;
    }
    
    // 保护用户的宽度设置
    if (userWidth && userWidth > 0) {
      titleElement.style.setProperty('width', userWidth + 'px', 'important');
      titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
      titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
      console.log('🛡️ 保护用户宽度:', userWidth + 'px');
    }
    
    console.log('✅ 完整样式应用到画布完成');
  };
  
  console.log('✅ 所有样式类型在画布上的显示功能已修复');
}

// 测试所有样式类型在画布上的显示
function testAllStylesOnCanvas(sectionId) {
  console.log('🧪 测试所有样式类型在画布上的显示');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  // 完整的样式测试列表
  const allTestStyles = [
    { type: 'default', primaryColor: '#000000', secondaryColor: '#000000', textColor: '#000000', name: '默认' },
    { type: 'gradient', primaryColor: '#667eea', secondaryColor: '#764ba2', textColor: '#ffffff', name: '渐变' },
    { type: 'border-left', primaryColor: '#51cf66', secondaryColor: '#51cf66', textColor: '#000000', name: '左边框' },
    { type: 'border-bottom', primaryColor: '#339af0', secondaryColor: '#339af0', textColor: '#000000', name: '下边框' },
    { type: 'shadow', primaryColor: '#ffd93d', secondaryColor: '#ffd93d', textColor: '#000000', name: '阴影' },
    { type: 'rounded', primaryColor: '#ff8cc8', secondaryColor: '#ff8cc8', textColor: '#ffffff', name: '圆角' },
    { type: 'border-dashed', primaryColor: '#20c997', secondaryColor: '#20c997', textColor: '#000000', name: '虚线边框' },
    { type: 'border-dotted', primaryColor: '#fd7e14', secondaryColor: '#fd7e14', textColor: '#000000', name: '点线边框' },
    { type: 'underline-fancy', primaryColor: '#e83e8c', secondaryColor: '#e83e8c', textColor: '#000000', name: '花式下划线' },
    { type: 'pattern', primaryColor: '#6f42c1', secondaryColor: '#e83e8c', textColor: '#ffffff', name: '图案' },
    { type: 'arrow-left', primaryColor: '#28a745', secondaryColor: '#28a745', textColor: '#ffffff', name: '左箭头' },
    { type: 'arrow-right', primaryColor: '#dc3545', secondaryColor: '#dc3545', textColor: '#ffffff', name: '右箭头' },
    { type: 'arrow-both', primaryColor: '#17a2b8', secondaryColor: '#17a2b8', textColor: '#ffffff', name: '双箭头' }
  ];
  
  console.log(`将测试 ${allTestStyles.length} 种样式类型`);
  
  allTestStyles.forEach((testStyle, index) => {
    setTimeout(() => {
      console.log(`--- 测试样式 ${index + 1}/${allTestStyles.length}: ${testStyle.name} (${testStyle.type}) ---`);
      
      // 设置样式到section
      section.titleBarStyle = {
        type: testStyle.type,
        primaryColor: testStyle.primaryColor,
        secondaryColor: testStyle.secondaryColor,
        textColor: testStyle.textColor,
        borderRadius: 5,
        padding: 10,
        fontSize: 26
      };
      
      // 应用样式
      applyTitleBarStyleToElement(section);
      
      setTimeout(() => {
        const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        if (titleElement) {
          console.log(`${testStyle.name} 样式应用结果:`, {
            background: titleElement.style.background || '无',
            border: titleElement.style.border || '无',
            textShadow: titleElement.style.textShadow || '无',
            color: titleElement.style.color || '默认',
            textDecoration: titleElement.style.textDecoration || '无',
            classList: Array.from(titleElement.classList).join(', ') || '无'
          });
        }
        
        console.log(`✅ ${testStyle.name} 样式测试完成`);
        
        if (index === allTestStyles.length - 1) {
          console.log('=== 所有样式类型测试完成 ===');
          console.log('请检查画布上的标题是否显示了所有样式效果');
        }
      }, 200);
    }, index * 2000); // 每个样式停留2秒
  });
}

// 暴露到全局
window.fixAllTitleStylesOnCanvas = fixAllTitleStylesOnCanvas;
window.testAllStylesOnCanvas = testAllStylesOnCanvas;

// 立即修复所有样式类型的显示
fixAllTitleStylesOnCanvas();

// 修复箭头样式的显示和位置问题
function fixArrowStyles() {
  console.log('🏹 修复箭头样式显示和位置问题');
  
  // 1. 创建箭头样式的CSS规则
  const arrowStyleCSS = `
    /* 左箭头样式 */
    .title-arrow-left {
      position: relative;
      margin-left: 0 !important;
      padding-left: 30px !important;
    }
    
    .title-arrow-left::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 15px solid transparent;
      border-bottom: 15px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    /* 右箭头样式 */
    .title-arrow-right {
      position: relative;
      margin-right: 0 !important;
      padding-right: 30px !important;
    }
    
    .title-arrow-right::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 15px solid transparent;
      border-bottom: 15px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
    
    /* 双箭头样式 */
    .title-arrow-both {
      position: relative;
      margin: 0 !important;
      padding-left: 30px !important;
      padding-right: 30px !important;
    }
    
    .title-arrow-both::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 15px solid transparent;
      border-bottom: 15px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    .title-arrow-both::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 15px solid transparent;
      border-bottom: 15px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
  `;
  
  // 2. 添加CSS规则到页面
  let arrowStyleElement = document.getElementById('arrow-styles');
  if (!arrowStyleElement) {
    arrowStyleElement = document.createElement('style');
    arrowStyleElement.id = 'arrow-styles';
    document.head.appendChild(arrowStyleElement);
  }
  arrowStyleElement.textContent = arrowStyleCSS;
  
  console.log('✅ 箭头样式CSS已添加');
  
  // 3. 修复样式应用函数，正确处理箭头样式
  const originalApply = window.applyTitleBarStyleToElement;
  
  window.applyTitleBarStyleToElement = function(section) {
    console.log('🎨 应用样式（包含修复的箭头样式）:', section.id);
    
    const sectionElement = document.querySelector(`[data-id="${section.id}"]`);
    if (!sectionElement) {
      console.error('找不到section元素:', section.id);
      return;
    }
    
    const titleElement = sectionElement.querySelector('.content-title, .section-title-bar');
    if (!titleElement) {
      console.error('找不到标题元素');
      return;
    }
    
    if (!section.titleBarStyle) {
      console.log('没有样式设置，跳过');
      return;
    }
    
    const style = section.titleBarStyle;
    console.log('应用的样式:', style);
    
    // 保存用户的宽度设置
    const userWidth = section.titleBarWidth;
    
    // 应用基础样式
    if (style.fontSize && style.fontSize !== 26) {
      titleElement.style.fontSize = style.fontSize + 'px';
    }
    titleElement.style.color = style.textColor || '#000';
    
    if (style.padding && style.padding !== 10) {
      titleElement.style.padding = style.padding + 'px 24px';
    }
    
    titleElement.style.borderRadius = (style.borderRadius || 0) + 'px';
    
    // 清除所有之前的样式和类名
    titleElement.style.background = 'none';
    titleElement.style.border = 'none';
    titleElement.style.textShadow = 'none';
    titleElement.style.boxShadow = 'none';
    titleElement.style.textDecoration = 'none';
    titleElement.style.position = 'relative';
    titleElement.style.marginLeft = '';
    titleElement.style.marginRight = '';
    titleElement.style.paddingLeft = '';
    titleElement.style.paddingRight = '';
    
    // 移除所有箭头相关的类名
    titleElement.classList.remove('title-arrow-left', 'title-arrow-right', 'title-arrow-both');
    titleElement.style.removeProperty('--arrow-color');
    
    // 应用装饰样式
    switch (style.type) {
      case 'default':
        console.log('应用默认样式');
        break;
        
      case 'gradient':
        console.log('应用渐变样式');
        titleElement.style.background = `linear-gradient(to right, ${style.primaryColor}, ${style.secondaryColor})`;
        break;
        
        
      case 'border-left':
        console.log('应用左边框样式');
        titleElement.style.borderLeft = `6px solid ${style.primaryColor}`;
        break;
        
      case 'border-bottom':
        console.log('应用下边框样式');
        titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
        break;
        
      case 'shadow':
        console.log('应用阴影样式');
        titleElement.style.textShadow = `2px 2px 4px ${style.primaryColor}`;
        break;
        
      case 'rounded':
        console.log('应用圆角样式');
        titleElement.style.background = style.primaryColor;
        titleElement.style.borderRadius = '20px';
        break;
        
      case 'border-dashed':
        console.log('应用虚线边框样式');
        titleElement.style.border = `2px dashed ${style.primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'border-dotted':
        console.log('应用点线边框样式');
        titleElement.style.border = `2px dotted ${style.primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'underline-fancy':
        console.log('应用花式下划线样式');
        titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
        titleElement.style.borderBottomStyle = 'double';
        break;
        
      case 'pattern':
        console.log('应用图案样式');
        titleElement.style.background = `repeating-linear-gradient(45deg, ${style.primaryColor}, ${style.primaryColor} 10px, ${style.secondaryColor} 10px, ${style.secondaryColor} 20px)`;
        break;
        
      case 'arrow-left':
        console.log('应用左箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.classList.add('title-arrow-left');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-right':
        console.log('应用右箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.classList.add('title-arrow-right');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-both':
        console.log('应用双箭头样式');
        titleElement.style.background = style.primaryColor;
        titleElement.classList.add('title-arrow-both');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
        
      default:
        console.log('未知样式类型:', style.type);
        break;
    }
    
    // 保护用户的宽度设置
    if (userWidth && userWidth > 0) {
      titleElement.style.setProperty('width', userWidth + 'px', 'important');
      titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
      titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
      console.log('🛡️ 保护用户宽度:', userWidth + 'px');
    }
    
    console.log('✅ 样式应用完成（包含箭头修复）');
  };
  
  console.log('✅ 箭头样式修复完成');
}

// 测试箭头样式
function testArrowStyles(sectionId) {
  console.log('🧪 测试箭头样式');
  console.log('目标区域:', sectionId);
  
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.log('❌ 未找到section');
    return;
  }
  
  const arrowStyles = [
    { type: 'arrow-left', primaryColor: '#28a745', name: '左箭头' },
    { type: 'arrow-right', primaryColor: '#dc3545', name: '右箭头' },
    { type: 'arrow-both', primaryColor: '#17a2b8', name: '双箭头' },
    { type: 'default', primaryColor: '#000000', name: '默认（清除）' }
  ];
  
  arrowStyles.forEach((testStyle, index) => {
    setTimeout(() => {
      console.log(`--- 测试 ${testStyle.name} 样式 ---`);
      
      // 设置样式
      section.titleBarStyle = {
        type: testStyle.type,
        primaryColor: testStyle.primaryColor,
        secondaryColor: testStyle.primaryColor,
        textColor: '#ffffff',
        borderRadius: 5,
        padding: 10,
        fontSize: 26
      };
      
      // 应用样式
      applyTitleBarStyleToElement(section);
      
      setTimeout(() => {
        const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
        if (titleElement) {
          console.log(`${testStyle.name} 应用结果:`, {
            classList: Array.from(titleElement.classList).join(', '),
            arrowColor: titleElement.style.getPropertyValue('--arrow-color'),
            background: titleElement.style.background,
            paddingLeft: titleElement.style.paddingLeft,
            paddingRight: titleElement.style.paddingRight,
            marginLeft: titleElement.style.marginLeft,
            marginRight: titleElement.style.marginRight
          });
        }
        
        console.log(`✅ ${testStyle.name} 测试完成`);
        
        if (index === arrowStyles.length - 1) {
          console.log('=== 箭头样式测试完成 ===');
        }
      }, 500);
    }, index * 2000);
  });
}

// 暴露到全局
window.fixArrowStyles = fixArrowStyles;
window.testArrowStyles = testArrowStyles;

// 立即修复箭头样式
fixArrowStyles();

// 修复实时编辑面板与画布同步问题
function fixRealTimeStyleSync() {
  console.log('🔄 修复实时编辑面板与画布同步问题');
  
  // 1. 重写updateTitleBarStyle函数，确保实时同步
  if (typeof updateTitleBarStyle === 'function') {
    window.updateTitleBarStyle = function() {
      console.log('🎨 执行实时样式同步更新...');
      
      try {
        // 获取编辑面板中的所有参数
        const styleType = document.getElementById('titleBarStyle')?.value;
        let primaryColor = document.getElementById('primaryColor')?.value;
        let secondaryColor = document.getElementById('secondaryColor')?.value;
        const textColor = document.getElementById('textColor')?.value;
        const borderRadius = document.getElementById('borderRadius')?.value;
        const padding = document.getElementById('padding')?.value;
        const fontSize = document.getElementById('fontSize')?.value;
        const widthType = document.getElementById('widthType')?.value;
        const widthValue = document.getElementById('widthValue')?.value;
        
        console.log('获取的样式参数:', {
          styleType, primaryColor, secondaryColor, textColor, 
          borderRadius, padding, fontSize, widthType, widthValue
        });
        
        // 获取当前编辑的section
        const editorPanel = document.querySelector('.title-bar-inline-editor');
        if (!editorPanel) {
          console.log('未找到编辑面板');
          return;
        }
        
        const sectionId = editorPanel.getAttribute('data-section-id');
        const section = contentSections.find(s => s.id === sectionId);
        
        if (!section) {
          console.log('未找到对应的section:', sectionId);
          return;
        }
        
        console.log('当前编辑的区域:', sectionId);
        
        // 如果是新样式或没有保存的样式，使用预设颜色
        if (!section.titleBarStyle || section.titleBarStyle.type !== styleType) {
          primaryColor = primaryColor || '#4a8df8';
          secondaryColor = secondaryColor || '#8cb6f8';
        }
        
        // 更新预览（保持原有功能）
        updateTitleBarPreview(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize);
        
        // �� 关键：立即应用到画布上的实际元素
        const finalWidthType = widthType === '' ? null : widthType;
        const finalWidthValue = widthType === '' ? null : widthValue;
        
        console.log('立即应用到画布，参数:', {
          styleType, primaryColor, secondaryColor, textColor, 
          borderRadius, padding, fontSize, finalWidthType, finalWidthValue
        });
        
        // 调用实时应用函数
        applyTitleBarStyleRealTime(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, finalWidthType, finalWidthValue);
        
        console.log('✅ 实时样式同步更新完成');
        
      } catch (error) {
        console.error('❌ 实时样式同步出错:', error);
      }
    };
  }
  
  // 2. 确保applyTitleBarStyleRealTime正确工作
  if (typeof applyTitleBarStyleRealTime === 'function') {
    window.applyTitleBarStyleRealTime = function(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize, widthType, widthValue) {
      console.log('🎯 实时应用样式到画布:', { styleType, primaryColor, secondaryColor, textColor });
      
      try {
        // 获取当前编辑的section
        const editorPanel = document.querySelector('.title-bar-inline-editor');
        if (!editorPanel) {
          console.log('未找到编辑面板');
          return;
        }
        
        const sectionId = editorPanel.getAttribute('data-section-id');
        const section = contentSections.find(s => s.id === sectionId);
        
        if (!section) {
          console.log('未找到对应的section:', sectionId);
          return;
        }
        
        // 保存样式到section数据
        if (!section.titleBarStyle) {
          section.titleBarStyle = {};
        }
        
        // 保存用户的宽度设置
        const userWidth = section.titleBarWidth;
        
        section.titleBarStyle = {
          type: styleType,
          primaryColor: primaryColor,
          secondaryColor: secondaryColor,
          textColor: textColor,
          borderRadius: parseInt(borderRadius) || 0,
          padding: parseInt(padding) || 10,
          fontSize: parseInt(fontSize) || 26,
          widthType: widthType === '' ? null : widthType,
          widthValue: widthType === '' ? null : (parseInt(widthValue) || null)
        };
        
        console.log('样式已保存到section:', section.titleBarStyle);
        
        // 立即应用样式到实际元素
        applyTitleBarStyleToElement(section);
        
        console.log('✅ 实时样式应用到画布完成');
        
      } catch (error) {
        console.error('❌ 实时样式应用出错:', error);
      }
    };
  }
  
  // 3. 监听所有样式控件的变化，确保实时同步
  function setupRealTimeListeners() {
    const styleControls = [
      'titleBarStyle', 'primaryColor', 'secondaryColor', 'textColor',
      'borderRadius', 'padding', 'fontSize', 'widthType', 'widthValue'
    ];
    
    styleControls.forEach(controlId => {
      const control = document.getElementById(controlId);
      if (control) {
        // 移除可能的旧监听器
        const newControl = control.cloneNode(true);
        control.parentNode.replaceChild(newControl, control);
        
        // 添加新的实时监听器
        const eventType = newControl.type === 'range' ? 'input' : 'change';
        newControl.addEventListener(eventType, function() {
          console.log(`${controlId} 发生变化:`, this.value);
          // 延迟一点执行，确保所有值都已更新
          setTimeout(() => {
            updateTitleBarStyle();
          }, 50);
        });
        
        console.log(`✅ 已设置 ${controlId} 的实时监听器`);
      }
    });
  }
  
  // 延迟设置监听器，确保编辑面板已加载
  setTimeout(() => {
    setupRealTimeListeners();
  }, 1000);
  
  console.log('✅ 实时编辑面板与画布同步修复完成');
}

// 强制同步当前编辑面板的样式到画布
function forceSyncStyleToCanvas() {
  console.log('🔄 强制同步当前编辑面板样式到画布');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.log('❌ 未找到编辑面板');
    return;
  }
  
  const sectionId = editorPanel.getAttribute('data-section-id');
  console.log('当前编辑区域:', sectionId);
  
  // 获取编辑面板中的当前值
  const currentValues = {
    styleType: document.getElementById('titleBarStyle')?.value,
    primaryColor: document.getElementById('primaryColor')?.value,
    secondaryColor: document.getElementById('secondaryColor')?.value,
    textColor: document.getElementById('textColor')?.value,
    borderRadius: document.getElementById('borderRadius')?.value,
    padding: document.getElementById('padding')?.value,
    fontSize: document.getElementById('fontSize')?.value
  };
  
  console.log('编辑面板当前值:', currentValues);
  
  // 强制触发样式更新
  updateTitleBarStyle();
  
  console.log('✅ 强制同步完成');
}

// 测试实时同步功能
function testRealTimeSync(sectionId) {
  console.log('🧪 测试实时同步功能');
  
  // 1. 打开编辑面板
  console.log('请先打开标题样式编辑面板...');
  
  // 2. 等待用户操作
  setTimeout(() => {
    console.log('--- 检查编辑面板状态 ---');
    const editorPanel = document.querySelector('.title-bar-inline-editor');
    
    if (editorPanel) {
      const currentSectionId = editorPanel.getAttribute('data-section-id');
      console.log('编辑面板已打开，编辑区域:', currentSectionId);
      
      // 检查控件状态
      const controls = {
        styleSelect: document.getElementById('titleBarStyle'),
        primaryColor: document.getElementById('primaryColor'),
        textColor: document.getElementById('textColor')
      };
      
      console.log('控件状态:', {
        styleSelect: controls.styleSelect?.value,
        primaryColor: controls.primaryColor?.value,
        textColor: controls.textColor?.value
      });
      
      // 强制同步一次
      forceSyncStyleToCanvas();
      
    } else {
      console.log('❌ 编辑面板未打开，请先点击标题样式编辑按钮');
    }
  }, 2000);
}

// 暴露到全局
window.fixRealTimeStyleSync = fixRealTimeStyleSync;
window.forceSyncStyleToCanvas = forceSyncStyleToCanvas;
window.testRealTimeSync = testRealTimeSync;

// 立即修复实时同步
fixRealTimeStyleSync();

// 强制样式同步 - 最高优先级
function forceStyleSyncHighestPriority() {
  console.log('🔥 启动最高优先级样式同步机制');
  
  // 1. 创建强制样式应用函数
  window.forceApplyStyleToCanvas = function() {
    console.log('🎯 强制应用样式到画布（最高优先级）');
    
    const editorPanel = document.querySelector('.title-bar-inline-editor');
    if (!editorPanel) {
      console.log('❌ 未找到编辑面板');
      return false;
    }
    
    const sectionId = editorPanel.getAttribute('data-section-id');
    const section = contentSections.find(s => s.id === sectionId);
    
    if (!section) {
      console.log('❌ 未找到section:', sectionId);
      return false;
    }
    
    // 获取编辑面板的实时值
    const styleType = document.getElementById('titleBarStyle')?.value || 'default';
    const primaryColor = document.getElementById('primaryColor')?.value || '#4a8df8';
    const secondaryColor = document.getElementById('secondaryColor')?.value || '#8cb6f8';
    const textColor = document.getElementById('textColor')?.value || '#000000';
    const borderRadius = parseInt(document.getElementById('borderRadius')?.value) || 0;
    const padding = parseInt(document.getElementById('padding')?.value) || 10;
    const fontSize = parseInt(document.getElementById('fontSize')?.value) || 26;
    
    console.log('从编辑面板获取的样式:', {
      styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize
    });
    
    // 找到画布上的标题元素
    const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
    const titleElement = sectionElement?.querySelector('.content-title, .section-title-bar');
    
    if (!titleElement) {
      console.log('❌ 未找到画布标题元素');
      return false;
    }
    
    console.log('✅ 找到画布标题元素:', titleElement.className);
    
    // 保存用户的宽度设置（唯一不被覆盖的）
    const userWidth = section.titleBarWidth;
    const originalWidth = titleElement.style.width;
    const originalMaxWidth = titleElement.style.maxWidth;
    const originalMinWidth = titleElement.style.minWidth;
    
    console.log('保护的宽度设置:', { userWidth, originalWidth });
    
    // 🔥 强制清除所有样式，重新开始
    titleElement.removeAttribute('style');
    titleElement.className = titleElement.className.replace(/title-arrow-\w+/g, '').trim();
    
    // 应用基础样式
    titleElement.style.fontSize = fontSize + 'px';
    titleElement.style.color = textColor;
    titleElement.style.padding = padding + 'px 24px';
    titleElement.style.borderRadius = borderRadius + 'px';
    titleElement.style.position = 'relative';
    titleElement.style.display = 'inline-block';
    
    // 🎨 应用装饰样式（最高优先级）
    console.log('应用装饰样式:', styleType);
    
    switch (styleType) {
      case 'default':
        // 默认样式，只保留基础样式
        break;
        
        
      case 'gradient':
        titleElement.style.background = `linear-gradient(to right, ${primaryColor}, ${secondaryColor})`;
        titleElement.style.color = textColor;
        break;
        
      case 'border-left':
        titleElement.style.borderLeft = `6px solid ${primaryColor}`;
        titleElement.style.paddingLeft = (padding + 10) + 'px';
        break;
        
      case 'border-bottom':
        titleElement.style.borderBottom = `3px solid ${primaryColor}`;
        break;
        
      case 'border-dashed':
        titleElement.style.border = `2px dashed ${primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'border-dotted':
        titleElement.style.border = `2px dotted ${primaryColor}`;
        titleElement.style.borderRadius = '8px';
        break;
        
      case 'shadow':
        titleElement.style.textShadow = `2px 2px 4px ${primaryColor}`;
        break;
        
      case 'rounded':
        titleElement.style.background = primaryColor;
        titleElement.style.borderRadius = '20px';
        titleElement.style.color = textColor;
        break;
        
      case 'underline-fancy':
        titleElement.style.borderBottom = `3px double ${primaryColor}`;
        break;
        
      case 'pattern':
        titleElement.style.background = `repeating-linear-gradient(45deg, ${primaryColor}, ${primaryColor} 10px, ${secondaryColor} 10px, ${secondaryColor} 20px)`;
        titleElement.style.color = textColor;
        break;
        
      case 'arrow-left':
        titleElement.style.background = primaryColor;
        titleElement.style.color = textColor;
        titleElement.style.paddingLeft = '30px';
        titleElement.classList.add('title-arrow-left');
        titleElement.style.setProperty('--arrow-color', primaryColor);
        break;
        
      case 'arrow-right':
        titleElement.style.background = primaryColor;
        titleElement.style.color = textColor;
        titleElement.style.paddingRight = '30px';
        titleElement.classList.add('title-arrow-right');
        titleElement.style.setProperty('--arrow-color', primaryColor);
        break;
        
      case 'arrow-both':
        titleElement.style.background = primaryColor;
        titleElement.style.color = textColor;
        titleElement.style.paddingLeft = '30px';
        titleElement.style.paddingRight = '30px';
        titleElement.classList.add('title-arrow-both');
        titleElement.style.setProperty('--arrow-color', primaryColor);
        break;
        
    }
    
    // 🛡️ 最后恢复宽度设置（唯一保护的属性）
    if (userWidth && userWidth > 0) {
      titleElement.style.setProperty('width', userWidth + 'px', 'important');
      titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
      titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
      console.log('🛡️ 恢复保护的宽度:', userWidth + 'px');
    } else if (originalWidth) {
      titleElement.style.width = originalWidth;
      titleElement.style.maxWidth = originalMaxWidth;
      titleElement.style.minWidth = originalMinWidth;
      console.log('🛡️ 恢复原始宽度:', originalWidth);
    }
    
    // 保存样式到section数据
    section.titleBarStyle = {
      type: styleType,
      primaryColor: primaryColor,
      secondaryColor: secondaryColor,
      textColor: textColor,
      borderRadius: borderRadius,
      padding: padding,
      fontSize: fontSize
    };
    
    console.log('✅ 强制样式应用完成');
    return true;
  };
  
  // 2. 监听编辑面板的所有变化
  function setupHighestPriorityListeners() {
    const controls = ['titleBarStyle', 'primaryColor', 'secondaryColor', 'textColor', 'borderRadius', 'padding', 'fontSize'];
    
    controls.forEach(controlId => {
      // 使用事件委托监听
      document.addEventListener('change', function(e) {
        if (e.target.id === controlId) {
          console.log(`🎯 检测到 ${controlId} 变化:`, e.target.value);
          setTimeout(() => {
            forceApplyStyleToCanvas();
          }, 50);
        }
      });
      
      document.addEventListener('input', function(e) {
        if (e.target.id === controlId && e.target.type === 'range') {
          console.log(`🎯 检测到 ${controlId} 滑块变化:`, e.target.value);
          setTimeout(() => {
            forceApplyStyleToCanvas();
          }, 50);
        }
      });
    });
    
    console.log('✅ 最高优先级监听器已设置');
  }
  
  // 3. 重写所有相关函数，确保优先级
  window.updateTitleBarStyle = function() {
    console.log('🔥 updateTitleBarStyle - 使用最高优先级同步');
    updateTitleBarPreview(); // 更新预览
    forceApplyStyleToCanvas(); // 强制同步到画布
  };
  
  // 立即设置监听器
  setupHighestPriorityListeners();
  
  console.log('✅ 最高优先级样式同步机制已启动');
}

// 立即测试同步
function testImmediateSync() {
  console.log('🧪 立即测试样式同步');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.log('请先打开标题样式编辑面板');
    return;
  }
  
  console.log('编辑面板已打开，执行强制同步...');
  const success = forceApplyStyleToCanvas();
  
  if (success) {
    console.log('✅ 同步成功！现在编辑面板的任何变化都会立即同步到画布');
  } else {
    console.log('❌ 同步失败，请检查编辑面板状态');
  }
}

// 暴露到全局
window.forceStyleSyncHighestPriority = forceStyleSyncHighestPriority;
window.testImmediateSync = testImmediateSync;

// 立即启动最高优先级同步
forceStyleSyncHighestPriority();

console.log('🔥 最高优先级样式同步系统已加载');
console.log('现在打开标题样式编辑面板，任何变化都会立即同步到画布！');

// 详细检查箭头和装饰线样式的视觉差异
function debugStyleVisualDifferences() {
  console.log('🔍 检查箭头和装饰线样式的视觉差异');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.log('❌ 请先打开标题样式编辑面板');
    return;
  }
  
  const sectionId = editorPanel.getAttribute('data-section-id');
  console.log('当前编辑区域:', sectionId);
  
  // 1. 检查实时预览元素
  const previewElement = document.getElementById('titleBarPreview')?.querySelector('.preview-text');
  console.log('--- 实时预览元素检查 ---');
  if (previewElement) {
    console.log('预览元素存在:', true);
    console.log('预览元素HTML:', previewElement.outerHTML);
    console.log('预览元素样式:', {
      background: previewElement.style.background,
      border: previewElement.style.border,
      textShadow: previewElement.style.textShadow,
      padding: previewElement.style.padding,
      position: previewElement.style.position,
      className: previewElement.className,
      pseudoElements: '需要检查CSS规则'
    });
  } else {
    console.log('❌ 未找到预览元素');
  }
  
  // 2. 检查画布元素
  const canvasElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
  console.log('--- 画布元素检查 ---');
  if (canvasElement) {
    console.log('画布元素存在:', true);
    console.log('画布元素HTML:', canvasElement.outerHTML);
    console.log('画布元素样式:', {
      background: canvasElement.style.background,
      border: canvasElement.style.border,
      textShadow: canvasElement.style.textShadow,
      padding: canvasElement.style.padding,
      position: canvasElement.style.position,
      className: canvasElement.className,
      arrowColor: canvasElement.style.getPropertyValue('--arrow-color')
    });
  } else {
    console.log('❌ 未找到画布元素');
  }
  
  // 3. 检查CSS规则是否存在
  console.log('--- CSS规则检查 ---');
  const styleSheets = Array.from(document.styleSheets);
  let foundArrowRules = [];
  
  styleSheets.forEach((sheet, index) => {
    try {
      const rules = Array.from(sheet.cssRules || sheet.rules || []);
      rules.forEach(rule => {
        if (rule.selectorText && (
          rule.selectorText.includes('title-arrow') || 
          rule.selectorText.includes('arrow-left') ||
          rule.selectorText.includes('arrow-right') ||
          rule.selectorText.includes('arrow-both')
        )) {
          foundArrowRules.push({
            selector: rule.selectorText,
            cssText: rule.cssText,
            sheetIndex: index
          });
        }
      });
    } catch (e) {
      console.log(`无法访问样式表 ${index}:`, e.message);
    }
  });
  
  console.log('找到的箭头CSS规则:', foundArrowRules);
  
  // 4. 检查当前选择的样式类型
  const currentStyleType = document.getElementById('titleBarStyle')?.value;
  const currentPrimaryColor = document.getElementById('primaryColor')?.value;
  
  console.log('--- 当前样式设置 ---');
  console.log('样式类型:', currentStyleType);
  console.log('主色调:', currentPrimaryColor);
  
  // 5. 测试箭头样式应用
  if (['arrow-left', 'arrow-right', 'arrow-both'].includes(currentStyleType)) {
    console.log('--- 箭头样式详细分析 ---');
    
    // 检查预览元素的伪元素
    if (previewElement) {
      const previewComputed = window.getComputedStyle(previewElement);
      const previewBefore = window.getComputedStyle(previewElement, '::before');
      const previewAfter = window.getComputedStyle(previewElement, '::after');
      
      console.log('预览元素计算样式:', {
        position: previewComputed.position,
        paddingLeft: previewComputed.paddingLeft,
        paddingRight: previewComputed.paddingRight
      });
      
      console.log('预览元素伪元素::before:', {
        content: previewBefore.content,
        borderRight: previewBefore.borderRight,
        borderLeft: previewBefore.borderLeft,
        left: previewBefore.left,
        right: previewBefore.right
      });
      
      console.log('预览元素伪元素::after:', {
        content: previewAfter.content,
        borderRight: previewAfter.borderRight,
        borderLeft: previewAfter.borderLeft,
        left: previewAfter.left,
        right: previewAfter.right
      });
    }
    
    // 检查画布元素的伪元素
    if (canvasElement) {
      const canvasComputed = window.getComputedStyle(canvasElement);
      const canvasBefore = window.getComputedStyle(canvasElement, '::before');
      const canvasAfter = window.getComputedStyle(canvasElement, '::after');
      
      console.log('画布元素计算样式:', {
        position: canvasComputed.position,
        paddingLeft: canvasComputed.paddingLeft,
        paddingRight: canvasComputed.paddingRight
      });
      
      console.log('画布元素伪元素::before:', {
        content: canvasBefore.content,
        borderRight: canvasBefore.borderRight,
        borderLeft: canvasBefore.borderLeft,
        left: canvasBefore.left,
        right: canvasBefore.right
      });
      
      console.log('画布元素伪元素::after:', {
        content: canvasAfter.content,
        borderRight: canvasAfter.borderRight,
        borderLeft: canvasAfter.borderLeft,
        left: canvasAfter.left,
        right: canvasAfter.right
      });
    }
  }
  
  return {
    previewElement,
    canvasElement,
    foundArrowRules,
    currentStyleType,
    currentPrimaryColor
  };
}

// 修复箭头和装饰线样式的视觉差异
function fixArrowStyleVisualDifferences() {
  console.log('🔧 修复箭头和装饰线样式的视觉差异');
  
  // 1. 确保箭头CSS规则正确且完整
  const enhancedArrowCSS = `
    /* 预览面板的箭头样式 */
    #titleBarPreview .preview-text.title-arrow-left {
      position: relative;
      padding-left: 30px !important;
      margin-left: 0 !important;
    }
    
    #titleBarPreview .preview-text.title-arrow-left::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    #titleBarPreview .preview-text.title-arrow-right {
      position: relative;
      padding-right: 30px !important;
      margin-right: 0 !important;
    }
    
    #titleBarPreview .preview-text.title-arrow-right::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
    
    #titleBarPreview .preview-text.title-arrow-both {
      position: relative;
      padding-left: 30px !important;
      padding-right: 30px !important;
      margin: 0 !important;
    }
    
    #titleBarPreview .preview-text.title-arrow-both::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    #titleBarPreview .preview-text.title-arrow-both::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
    
    /* 画布上的箭头样式 */
    .content-title.title-arrow-left,
    .section-title-bar.title-arrow-left {
      position: relative;
      padding-left: 30px !important;
      margin-left: 0 !important;
    }
    
    .content-title.title-arrow-left::before,
    .section-title-bar.title-arrow-left::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    .content-title.title-arrow-right,
    .section-title-bar.title-arrow-right {
      position: relative;
      padding-right: 30px !important;
      margin-right: 0 !important;
    }
    
    .content-title.title-arrow-right::after,
    .section-title-bar.title-arrow-right::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
    
    .content-title.title-arrow-both,
    .section-title-bar.title-arrow-both {
      position: relative;
      padding-left: 30px !important;
      padding-right: 30px !important;
      margin: 0 !important;
    }
    
    .content-title.title-arrow-both::before,
    .section-title-bar.title-arrow-both::before {
      content: '';
      position: absolute;
      left: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-right: 15px solid var(--arrow-color, #667eea);
    }
    
    .content-title.title-arrow-both::after,
    .section-title-bar.title-arrow-both::after {
      content: '';
      position: absolute;
      right: -15px;
      top: 50%;
      transform: translateY(-50%);
      width: 0;
      height: 0;
      border-top: 12px solid transparent;
      border-bottom: 12px solid transparent;
      border-left: 15px solid var(--arrow-color, #667eea);
    }
  `;
  
  // 2. 更新CSS规则
  let arrowStyleElement = document.getElementById('enhanced-arrow-styles');
  if (!arrowStyleElement) {
    arrowStyleElement = document.createElement('style');
    arrowStyleElement.id = 'enhanced-arrow-styles';
    document.head.appendChild(arrowStyleElement);
  }
  arrowStyleElement.textContent = enhancedArrowCSS;
  
  console.log('✅ 增强的箭头CSS规则已更新');
  
  // 3. 修复预览更新函数
  const originalUpdatePreview = window.updateTitleBarPreview;
  
  window.updateTitleBarPreview = function(styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize) {
    console.log('🎨 更新预览（包含箭头修复）:', styleType);
    
    const preview = document.getElementById('titleBarPreview');
    const previewText = preview?.querySelector('.preview-text');
    
    if (!previewText) return;
    
    // 清除所有箭头类名
    previewText.classList.remove('title-arrow-left', 'title-arrow-right', 'title-arrow-both');
    previewText.style.removeProperty('--arrow-color');
    
    // 应用基础样式
    previewText.style.cssText = `
      font-size: ${fontSize}px;
      color: ${textColor};
      padding: ${padding}px;
      border-radius: ${borderRadius}px;
      margin: 0;
      font-weight: bold;
      position: relative;
      text-shadow: none;
      box-shadow: none;
      background: none;
      border: none;
    `;
    
    // 应用装饰样式
    switch (styleType) {
      case 'arrow-left':
        previewText.style.background = primaryColor;
        previewText.classList.add('title-arrow-left');
        previewText.style.setProperty('--arrow-color', primaryColor);
        break;
        
      case 'arrow-right':
        previewText.style.background = primaryColor;
        previewText.classList.add('title-arrow-right');
        previewText.style.setProperty('--arrow-color', primaryColor);
        break;
        
      case 'arrow-both':
        previewText.style.background = primaryColor;
        previewText.classList.add('title-arrow-both');
        previewText.style.setProperty('--arrow-color', primaryColor);
        break;
        
      default:
        // 调用原始预览函数处理其他样式
        if (originalUpdatePreview) {
          originalUpdatePreview.call(this, styleType, primaryColor, secondaryColor, textColor, borderRadius, padding, fontSize);
        }
    }
    
    console.log('✅ 预览更新完成（包含箭头）');
  };
  
  console.log('✅ 箭头和装饰线样式视觉差异修复完成');
}

// 对比测试预览和画布的箭头效果
function compareArrowEffects() {
  console.log('🔄 对比测试预览和画布的箭头效果');
  
  const testStyles = ['arrow-left', 'arrow-right', 'arrow-both'];
  const testColor = '#ff6b6b';
  
  testStyles.forEach((styleType, index) => {
    setTimeout(() => {
      console.log(`--- 测试 ${styleType} ---`);
      
      // 设置编辑面板的值
      const styleSelect = document.getElementById('titleBarStyle');
      const colorInput = document.getElementById('primaryColor');
      
      if (styleSelect) styleSelect.value = styleType;
      if (colorInput) colorInput.value = testColor;
      
      // 更新预览
      updateTitleBarPreview(styleType, testColor, testColor, '#ffffff', 5, 10, 26);
      
      // 强制应用到画布
      forceApplyStyleToCanvas();
      
      setTimeout(() => {
        // 检查结果
        const result = debugStyleVisualDifferences();
        console.log(`${styleType} 对比结果已输出到控制台`);
      }, 500);
      
    }, index * 3000);
  });
}

// 暴露到全局
window.debugStyleVisualDifferences = debugStyleVisualDifferences;
window.fixArrowStyleVisualDifferences = fixArrowStyleVisualDifferences;
window.compareArrowEffects = compareArrowEffects;

// 立即执行修复
fixArrowStyleVisualDifferences();

// 紧急修复画布箭头显示问题
function emergencyFixCanvasArrows() {
  console.log('🚨 紧急修复画布箭头显示问题');
  
  // 1. 检查当前画布箭头状态
  const canvasElements = document.querySelectorAll('.content-title, .section-title-bar');
  console.log('找到画布标题元素数量:', canvasElements.length);
  
  canvasElements.forEach((element, index) => {
    const hasArrowClass = element.classList.contains('title-arrow-left') || 
                         element.classList.contains('title-arrow-right') || 
                         element.classList.contains('title-arrow-both');
    
    if (hasArrowClass) {
      console.log(`元素 ${index + 1} 有箭头类:`, Array.from(element.classList));
      
      const computed = window.getComputedStyle(element);
      const beforeComputed = window.getComputedStyle(element, '::before');
      const afterComputed = window.getComputedStyle(element, '::after');
      
      console.log('计算样式:', {
        position: computed.position,
        paddingLeft: computed.paddingLeft,
        paddingRight: computed.paddingRight,
        arrowColor: element.style.getPropertyValue('--arrow-color')
      });
      
      console.log('伪元素::before:', {
        content: beforeComputed.content,
        display: beforeComputed.display,
        position: beforeComputed.position,
        borderRight: beforeComputed.borderRight
      });
      
      console.log('伪元素::after:', {
        content: afterComputed.content,
        display: afterComputed.display,
        position: afterComputed.position,
        borderLeft: afterComputed.borderLeft
      });
    }
  });
  
  // 2. 强制重建箭头CSS，确保高优先级
  const forceArrowCSS = `
    /* 强制箭头样式 - 最高优先级 */
    .content-title.title-arrow-left,
    .section-title-bar.title-arrow-left,
    [class*="title-arrow-left"] {
      position: relative !important;
      padding-left: 40px !important;
      overflow: visible !important;
    }
    
    .content-title.title-arrow-left::before,
    .section-title-bar.title-arrow-left::before,
    [class*="title-arrow-left"]::before {
      content: '' !important;
      position: absolute !important;
      left: -20px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      width: 0 !important;
      height: 0 !important;
      border-top: 16px solid transparent !important;
      border-bottom: 16px solid transparent !important;
      border-right: 20px solid var(--arrow-color, #4285f4) !important;
      z-index: 10 !important;
      display: block !important;
    }
    
    .content-title.title-arrow-right,
    .section-title-bar.title-arrow-right,
    [class*="title-arrow-right"] {
      position: relative !important;
      padding-right: 40px !important;
      overflow: visible !important;
    }
    
    .content-title.title-arrow-right::after,
    .section-title-bar.title-arrow-right::after,
    [class*="title-arrow-right"]::after {
      content: '' !important;
      position: absolute !important;
      right: -20px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      width: 0 !important;
      height: 0 !important;
      border-top: 16px solid transparent !important;
      border-bottom: 16px solid transparent !important;
      border-left: 20px solid var(--arrow-color, #4285f4) !important;
      z-index: 10 !important;
      display: block !important;
    }
    
    .content-title.title-arrow-both,
    .section-title-bar.title-arrow-both,
    [class*="title-arrow-both"] {
      position: relative !important;
      padding-left: 40px !important;
      padding-right: 40px !important;
      overflow: visible !important;
    }
    
    .content-title.title-arrow-both::before,
    .section-title-bar.title-arrow-both::before,
    [class*="title-arrow-both"]::before {
      content: '' !important;
      position: absolute !important;
      left: -20px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      width: 0 !important;
      height: 0 !important;
      border-top: 16px solid transparent !important;
      border-bottom: 16px solid transparent !important;
      border-right: 20px solid var(--arrow-color, #4285f4) !important;
      z-index: 10 !important;
      display: block !important;
    }
    
    .content-title.title-arrow-both::after,
    .section-title-bar.title-arrow-both::after,
    [class*="title-arrow-both"]::after {
      content: '' !important;
      position: absolute !important;
      right: -20px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      width: 0 !important;
      height: 0 !important;
      border-top: 16px solid transparent !important;
      border-bottom: 16px solid transparent !important;
      border-left: 20px solid var(--arrow-color, #4285f4) !important;
      z-index: 10 !important;
      display: block !important;
    }
  `;
  
  // 3. 移除旧的样式，添加新的强制样式
  const oldStyle = document.getElementById('enhanced-arrow-styles');
  if (oldStyle) {
    oldStyle.remove();
  }
  
  const forceStyleElement = document.createElement('style');
  forceStyleElement.id = 'force-arrow-styles';
  forceStyleElement.textContent = forceArrowCSS;
  document.head.appendChild(forceStyleElement);
  
  console.log('✅ 强制箭头CSS已应用');
  
  // 4. 立即测试箭头效果
  setTimeout(() => {
    testArrowVisibility();
  }, 500);
}

// 测试箭头可见性
function testArrowVisibility() {
  console.log('🧪 测试箭头可见性');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.log('请先打开标题样式编辑面板');
    return;
  }
  
  const sectionId = editorPanel.getAttribute('data-section-id');
  const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
  
  if (!titleElement) {
    console.log('❌ 未找到标题元素');
    return;
  }
  
  console.log('当前标题元素:', titleElement.textContent);
  console.log('当前类名:', titleElement.className);
  
  // 强制应用左箭头样式进行测试
  console.log('--- 强制测试左箭头 ---');
  
  // 清除所有箭头类
  titleElement.classList.remove('title-arrow-left', 'title-arrow-right', 'title-arrow-both');
  
  // 应用左箭头
  titleElement.style.background = '#4285f4';
  titleElement.style.color = '#ffffff';
  titleElement.style.setProperty('--arrow-color', '#4285f4');
  titleElement.classList.add('title-arrow-left');
  
  console.log('已应用左箭头样式');
  
  // 检查效果
  setTimeout(() => {
    const computed = window.getComputedStyle(titleElement);
    const beforeComputed = window.getComputedStyle(titleElement, '::before');
    
    console.log('应用后检查:', {
      hasClass: titleElement.classList.contains('title-arrow-left'),
      position: computed.position,
      paddingLeft: computed.paddingLeft,
      arrowColor: titleElement.style.getPropertyValue('--arrow-color'),
      beforeContent: beforeComputed.content,
      beforeDisplay: beforeComputed.display,
      beforeBorderRight: beforeComputed.borderRight,
      beforeLeft: beforeComputed.left,
      beforeTop: beforeComputed.top
    });
    
    if (beforeComputed.content === '""' && beforeComputed.borderRight.includes('20px')) {
      console.log('✅ 左箭头应该可见');
    } else {
      console.log('❌ 左箭头可能不可见');
      
      // 尝试直接用JavaScript创建箭头元素
      createArrowElement(titleElement, 'left', '#4285f4');
    }
  }, 200);
}

// 作为备选方案，直接用JavaScript创建箭头元素
function createArrowElement(parentElement, direction, color) {
  console.log('🔧 使用JavaScript直接创建箭头元素');
  
  // 移除可能存在的旧箭头
  const oldArrows = parentElement.querySelectorAll('.js-arrow');
  oldArrows.forEach(arrow => arrow.remove());
  
  const arrow = document.createElement('div');
  arrow.className = 'js-arrow';
  arrow.style.cssText = `
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 0;
    height: 0;
    z-index: 10;
    pointer-events: none;
  `;
  
  if (direction === 'left') {
    arrow.style.left = '-20px';
    arrow.style.borderTop = '16px solid transparent';
    arrow.style.borderBottom = '16px solid transparent';
    arrow.style.borderRight = `20px solid ${color}`;
  } else if (direction === 'right') {
    arrow.style.right = '-20px';
    arrow.style.borderTop = '16px solid transparent';
    arrow.style.borderBottom = '16px solid transparent';
    arrow.style.borderLeft = `20px solid ${color}`;
  }
  
  parentElement.style.position = 'relative';
  parentElement.appendChild(arrow);
  
  console.log('✅ JavaScript箭头元素已创建');
}

// 强制修复当前选中元素的箭头
function forceFixCurrentArrow() {
  console.log('🔨 强制修复当前选中元素的箭头');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (!editorPanel) {
    console.log('请先打开标题样式编辑面板');
    return;
  }
  
  const styleType = document.getElementById('titleBarStyle')?.value;
  const primaryColor = document.getElementById('primaryColor')?.value || '#4285f4';
  
  if (!['arrow-left', 'arrow-right', 'arrow-both'].includes(styleType)) {
    console.log('当前不是箭头样式:', styleType);
    return;
  }
  
  const sectionId = editorPanel.getAttribute('data-section-id');
  const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
  
  if (!titleElement) {
    console.log('❌ 未找到标题元素');
    return;
  }
  
  console.log('强制修复箭头:', styleType, primaryColor);
  
  // 使用JavaScript直接创建箭头
  if (styleType === 'arrow-left') {
    createArrowElement(titleElement, 'left', primaryColor);
  } else if (styleType === 'arrow-right') {
    createArrowElement(titleElement, 'right', primaryColor);
  } else if (styleType === 'arrow-both') {
    createArrowElement(titleElement, 'left', primaryColor);
    setTimeout(() => {
      createArrowElement(titleElement, 'right', primaryColor);
    }, 50);
  }
  
  console.log('✅ 强制箭头修复完成');
}

// 暴露到全局
window.emergencyFixCanvasArrows = emergencyFixCanvasArrows;
window.testArrowVisibility = testArrowVisibility;
window.createArrowElement = createArrowElement;
window.forceFixCurrentArrow = forceFixCurrentArrow;

// 立即执行紧急修复
emergencyFixCanvasArrows();

// 彻底解决预览和画布不一致问题
function thoroughlyFixPreviewCanvasSync() {
  console.log('🔬 彻底解决预览和画布不一致问题');
  
  // 1. 首先检查预览面板是如何工作的
  console.log('--- 分析预览面板机制 ---');
  
  const previewElement = document.getElementById('titleBarPreview')?.querySelector('.preview-text');
  if (previewElement) {
    console.log('预览元素HTML:', previewElement.outerHTML);
    console.log('预览元素所有样式:', window.getComputedStyle(previewElement));
    
    // 检查预览元素使用的CSS规则
    const previewSheets = Array.from(document.styleSheets);
    let previewRules = [];
    
    previewSheets.forEach(sheet => {
      try {
        const rules = Array.from(sheet.cssRules || []);
        rules.forEach(rule => {
          if (rule.selectorText && rule.selectorText.includes('preview-text')) {
            previewRules.push({
              selector: rule.selectorText,
              cssText: rule.cssText
            });
          }
        });
      } catch (e) {
        // 跨域样式表无法访问
      }
    });
    
    console.log('预览元素相关CSS规则:', previewRules);
  }
  
  // 2. 检查画布元素当前状态
  console.log('--- 分析画布元素状态 ---');
  
  const editorPanel = document.querySelector('.title-bar-inline-editor');
  if (editorPanel) {
    const sectionId = editorPanel.getAttribute('data-section-id');
    const canvasElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
    
    if (canvasElement) {
      console.log('画布元素HTML:', canvasElement.outerHTML);
      console.log('画布元素所有样式:', window.getComputedStyle(canvasElement));
    }
  }
  
  // 3. 创建完全同步的更新函数
  window.syncPreviewToCanvas = function() {
    console.log('🔄 执行完全同步');
    
    const preview = document.getElementById('titleBarPreview')?.querySelector('.preview-text');
    const editorPanel = document.querySelector('.title-bar-inline-editor');
    
    if (!preview || !editorPanel) {
      console.log('❌ 预览元素或编辑面板不存在');
      return false;
    }
    
    const sectionId = editorPanel.getAttribute('data-section-id');
    const canvas = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
    
    if (!canvas) {
      console.log('❌ 画布元素不存在');
      return false;
    }
    
    console.log('开始同步 预览 → 画布');
    
    // 获取预览元素的所有计算样式
    const previewStyles = window.getComputedStyle(preview);
    const previewBefore = window.getComputedStyle(preview, '::before');
    const previewAfter = window.getComputedStyle(preview, '::after');
    
    console.log('预览样式:', {
      background: previewStyles.background,
      border: previewStyles.border,
      color: previewStyles.color,
      padding: previewStyles.padding,
      fontSize: previewStyles.fontSize,
      borderRadius: previewStyles.borderRadius,
      position: previewStyles.position,
      className: preview.className
    });
    
    console.log('预览伪元素:', {
      beforeContent: previewBefore.content,
      beforeBorder: previewBefore.borderRight || previewBefore.borderLeft,
      afterContent: previewAfter.content,
      afterBorder: previewAfter.borderRight || previewAfter.borderLeft
    });
    
    // 完全复制预览的样式到画布
    canvas.style.background = previewStyles.background;
    canvas.style.border = previewStyles.border;
    canvas.style.color = previewStyles.color;
    canvas.style.padding = previewStyles.padding;
    canvas.style.fontSize = previewStyles.fontSize;
    canvas.style.borderRadius = previewStyles.borderRadius;
    canvas.style.position = 'relative';
    canvas.style.textShadow = previewStyles.textShadow;
    canvas.style.boxShadow = previewStyles.boxShadow;
    
    // 复制类名
    canvas.className = canvas.className.replace(/title-arrow-\w+/g, '');
    if (preview.className.includes('title-arrow-left')) {
      canvas.classList.add('title-arrow-left');
    }
    if (preview.className.includes('title-arrow-right')) {
      canvas.classList.add('title-arrow-right');
    }
    if (preview.className.includes('title-arrow-both')) {
      canvas.classList.add('title-arrow-both');
    }
    
    // 复制CSS变量
    const arrowColor = preview.style.getPropertyValue('--arrow-color');
    if (arrowColor) {
      canvas.style.setProperty('--arrow-color', arrowColor);
    }
    
    console.log('基础样式同步完成');
    
    // 处理伪元素 - 如果CSS伪元素不工作，用JavaScript创建
    setTimeout(() => {
      const canvasBefore = window.getComputedStyle(canvas, '::before');
      const canvasAfter = window.getComputedStyle(canvas, '::after');
      
      console.log('同步后画布伪元素:', {
        beforeContent: canvasBefore.content,
        beforeBorder: canvasBefore.borderRight || canvasBefore.borderLeft,
        afterContent: canvasAfter.content,
        afterBorder: canvasAfter.borderRight || canvasAfter.borderLeft
      });
      
      // 如果伪元素没有正确显示，用JavaScript创建
      if ((previewBefore.content === '""' && canvasBefore.content !== '""') ||
          (previewAfter.content === '""' && canvasAfter.content !== '""')) {
        
        console.log('⚠️ 伪元素同步失败，使用JavaScript创建');
        createJSArrowsFromPreview(canvas, preview);
      }
      
      console.log('✅ 完全同步完成');
      
      // 保护用户的宽度设置
      const section = contentSections.find(s => s.id === sectionId);
      if (section && section.titleBarWidth && section.titleBarWidth > 0) {
        canvas.style.setProperty('width', section.titleBarWidth + 'px', 'important');
        canvas.style.setProperty('max-width', section.titleBarWidth + 'px', 'important');
        canvas.style.setProperty('min-width', section.titleBarWidth + 'px', 'important');
        console.log('🛡️ 宽度保护:', section.titleBarWidth + 'px');
      }
      
    }, 100);
    
    return true;
  };
  
  // 4. 从预览创建JavaScript箭头
  function createJSArrowsFromPreview(canvasElement, previewElement) {
    console.log('🎯 从预览创建JavaScript箭头');
    
    // 清除旧的JavaScript箭头
    const oldArrows = canvasElement.querySelectorAll('.js-arrow');
    oldArrows.forEach(arrow => arrow.remove());
    
    const previewBefore = window.getComputedStyle(previewElement, '::before');
    const previewAfter = window.getComputedStyle(previewElement, '::after');
    
    // 创建左箭头
    if (previewBefore.content === '""' && previewBefore.borderRight !== 'none') {
      const leftArrow = document.createElement('div');
      leftArrow.className = 'js-arrow js-arrow-left';
      leftArrow.style.cssText = `
        content: '';
        position: absolute;
        left: ${previewBefore.left};
        top: ${previewBefore.top};
        transform: ${previewBefore.transform};
        width: 0;
        height: 0;
        border-top: ${previewBefore.borderTop};
        border-bottom: ${previewBefore.borderBottom};
        border-right: ${previewBefore.borderRight};
        z-index: 10;
        pointer-events: none;
      `;
      canvasElement.appendChild(leftArrow);
      console.log('✅ 左箭头已创建');
    }
    
    // 创建右箭头
    if (previewAfter.content === '""' && previewAfter.borderLeft !== 'none') {
      const rightArrow = document.createElement('div');
      rightArrow.className = 'js-arrow js-arrow-right';
      rightArrow.style.cssText = `
        content: '';
        position: absolute;
        right: ${previewAfter.right};
        top: ${previewAfter.top};
        transform: ${previewAfter.transform};
        width: 0;
        height: 0;
        border-top: ${previewAfter.borderTop};
        border-bottom: ${previewAfter.borderBottom};
        border-left: ${previewAfter.borderLeft};
        z-index: 10;
        pointer-events: none;
      `;
      canvasElement.appendChild(rightArrow);
      console.log('✅ 右箭头已创建');
    }
  }
  
  // 5. 重写所有样式更新函数，使用同步机制
  const originalUpdateStyle = window.updateTitleBarStyle;
  window.updateTitleBarStyle = function() {
    console.log('🎨 使用同步机制更新样式');
    
    // 先更新预览
    if (originalUpdateStyle) {
      originalUpdateStyle.call(this);
    }
    
    // 然后同步到画布
    setTimeout(() => {
      syncPreviewToCanvas();
    }, 100);
  };
  
  // 6. 监听所有控件变化
  const controls = ['titleBarStyle', 'primaryColor', 'secondaryColor', 'textColor', 'borderRadius', 'padding', 'fontSize'];
  
  controls.forEach(controlId => {
    document.addEventListener('change', function(e) {
      if (e.target.id === controlId) {
        setTimeout(() => {
          syncPreviewToCanvas();
        }, 150);
      }
    });
    
    document.addEventListener('input', function(e) {
      if (e.target.id === controlId && e.target.type === 'range') {
        setTimeout(() => {
          syncPreviewToCanvas();
        }, 50);
      }
    });
  });
  
  console.log('✅ 彻底同步机制已启动');
}

// 立即同步当前状态
function syncNow() {
  console.log('⚡ 立即同步当前状态');
  
  if (typeof syncPreviewToCanvas === 'function') {
    const success = syncPreviewToCanvas();
    if (success) {
      console.log('✅ 立即同步成功');
    } else {
      console.log('❌ 立即同步失败');
    }
  } else {
    console.log('请先运行: thoroughlyFixPreviewCanvasSync()');
  }
}

// 暴露到全局
window.thoroughlyFixPreviewCanvasSync = thoroughlyFixPreviewCanvasSync;
window.syncNow = syncNow;

// 立即执行彻底修复
thoroughlyFixPreviewCanvasSync();

console.log('🔥 彻底同步系统已加载');
console.log('现在任何预览变化都会完全同步到画布！');
console.log('如果需要立即同步，运行: syncNow()');

// 将实时编辑面板功能整合到区域设置面板
function integrateStyleIntoSectionPanel() {
  console.log('🔄 整合实时编辑功能到区域设置面板');
  
  // 1. 创建增强的区域设置面板样式控件
  function createIntegratedStyleControls(sectionId) {
    const section = contentSections.find(s => s.id === sectionId);
    if (!section) return '';
    
    const currentStyle = section.titleBarStyle || {
      type: 'default',
      primaryColor: '#4a8df8',
      secondaryColor: '#8cb6f8',
      textColor: '#000000',
      borderRadius: 5,
      padding: 10,
      fontSize: 26
    };
    
    return `
      <div class="toolbar-group">
        <span class="toolbar-label">标题装饰样式</span>
        <select class="toolbar-select" onchange="updateIntegratedTitleStyle('${sectionId}', 'type', this.value)" title="选择装饰样式">
          <option value="default" ${currentStyle.type === 'default' ? 'selected' : ''}>默认</option>
          <option value="gradient" ${currentStyle.type === 'gradient' ? 'selected' : ''}>渐变背景</option>
          <option value="border-left" ${currentStyle.type === 'border-left' ? 'selected' : ''}>左边框</option>
          <option value="border-bottom" ${currentStyle.type === 'border-bottom' ? 'selected' : ''}>下边框</option>
          <option value="border-dashed" ${currentStyle.type === 'border-dashed' ? 'selected' : ''}>虚线边框</option>
          <option value="border-dotted" ${currentStyle.type === 'border-dotted' ? 'selected' : ''}>点线边框</option>
          <option value="shadow" ${currentStyle.type === 'shadow' ? 'selected' : ''}>阴影效果</option>
          <option value="rounded" ${currentStyle.type === 'rounded' ? 'selected' : ''}>圆角背景</option>
          <option value="underline-fancy" ${currentStyle.type === 'underline-fancy' ? 'selected' : ''}>花式下划线</option>

          <option value="arrow-left" ${currentStyle.type === 'arrow-left' ? 'selected' : ''}>左箭头</option>
          <option value="arrow-right" ${currentStyle.type === 'arrow-right' ? 'selected' : ''}>右箭头</option>
          <option value="arrow-both" ${currentStyle.type === 'arrow-both' ? 'selected' : ''}>双箭头</option>
        </select>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">主色调</span>
        <div style="display: flex; gap: 8px; align-items: center;">
          <input type="color" value="${currentStyle.primaryColor}" onchange="updateIntegratedTitleStyle('${sectionId}', 'primaryColor', this.value)" style="width: 40px; height: 30px; border: none; border-radius: 4px; cursor: pointer;">
          <span style="font-size: 12px; color: #666;">${currentStyle.primaryColor}</span>
        </div>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">次色调</span>
        <div style="display: flex; gap: 8px; align-items: center;">
          <input type="color" value="${currentStyle.secondaryColor}" onchange="updateIntegratedTitleStyle('${sectionId}', 'secondaryColor', this.value)" style="width: 40px; height: 30px; border: none; border-radius: 4px; cursor: pointer;">
          <span style="font-size: 12px; color: #666;">${currentStyle.secondaryColor}</span>
        </div>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">文字颜色</span>
        <div style="display: flex; gap: 8px; align-items: center;">
          <input type="color" value="${currentStyle.textColor}" onchange="updateIntegratedTitleStyle('${sectionId}', 'textColor', this.value)" style="width: 40px; height: 30px; border: none; border-radius: 4px; cursor: pointer;">
          <span style="font-size: 12px; color: #666;">${currentStyle.textColor}</span>
        </div>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">边框圆角</span>
        <div class="width-controls">
          <input type="range" class="toolbar-range" min="0" max="20" value="${currentStyle.borderRadius}" oninput="updateIntegratedTitleStyleRealTime('${sectionId}', 'borderRadius', this.value)" onchange="updateIntegratedTitleStyle('${sectionId}', 'borderRadius', this.value)" title="边框圆角">
          <span class="toolbar-value" id="borderRadius-${sectionId}">${currentStyle.borderRadius}px</span>
        </div>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">内边距</span>
        <div class="width-controls">
          <input type="range" class="toolbar-range" min="5" max="30" value="${currentStyle.padding}" oninput="updateIntegratedTitleStyleRealTime('${sectionId}', 'padding', this.value)" onchange="updateIntegratedTitleStyle('${sectionId}', 'padding', this.value)" title="内边距">
          <span class="toolbar-value" id="padding-${sectionId}">${currentStyle.padding}px</span>
        </div>
      </div>
      
      <div class="toolbar-group">
        <span class="toolbar-label">字体大小</span>
        <div class="width-controls">
          <input type="range" class="toolbar-range" min="16" max="40" value="${currentStyle.fontSize}" oninput="updateIntegratedTitleStyleRealTime('${sectionId}', 'fontSize', this.value)" onchange="updateIntegratedTitleStyle('${sectionId}', 'fontSize', this.value)" title="字体大小">
          <span class="toolbar-value" id="fontSize-${sectionId}">${currentStyle.fontSize}px</span>
        </div>
      </div>
    `;
  }
  
  // 2. 创建集成样式更新函数
  window.updateIntegratedTitleStyle = function(sectionId, property, value) {
    console.log('🎨 更新集成标题样式:', sectionId, property, value);
    
    const section = contentSections.find(s => s.id === sectionId);
    if (!section) return;
    
    // 初始化样式对象
    if (!section.titleBarStyle) {
      section.titleBarStyle = {
        type: 'default',
        primaryColor: '#4a8df8',
        secondaryColor: '#8cb6f8',
        textColor: '#000000',
        borderRadius: 5,
        padding: 10,
        fontSize: 26
      };
    }
    
    // 更新属性
    if (property === 'borderRadius' || property === 'padding' || property === 'fontSize') {
      section.titleBarStyle[property] = parseInt(value);
    } else {
      section.titleBarStyle[property] = value;
    }
    
    console.log('样式已更新:', section.titleBarStyle);
    
    // 立即应用到画布
    applyIntegratedStyleToCanvas(sectionId);
  };
  
  // 3. 创建实时更新函数
  window.updateIntegratedTitleStyleRealTime = function(sectionId, property, value) {
    // 更新显示值
    const valueElement = document.getElementById(`${property}-${sectionId}`);
    if (valueElement) {
      valueElement.textContent = value + 'px';
    }
    
    // 立即更新样式
    updateIntegratedTitleStyle(sectionId, property, value);
  };
  
  // 4. 创建集成样式应用函数
  window.applyIntegratedStyleToCanvas = function(sectionId) {
    console.log('🎯 应用集成样式到画布:', sectionId);
    
    const section = contentSections.find(s => s.id === sectionId);
    if (!section || !section.titleBarStyle) return;
    
    const titleElement = document.querySelector(`[data-id="${sectionId}"] .content-title, [data-id="${sectionId}"] .section-title-bar`);
    if (!titleElement) return;
    
    const style = section.titleBarStyle;
    const userWidth = section.titleBarWidth; // 保护用户宽度
    
    console.log('应用样式:', style);
    
    // 清除所有旧样式
    titleElement.removeAttribute('style');
    titleElement.className = titleElement.className.replace(/title-arrow-\w+/g, '').trim();
    
    // 应用基础样式
    titleElement.style.fontSize = style.fontSize + 'px';
    titleElement.style.color = style.textColor;
    titleElement.style.padding = style.padding + 'px 24px';
    titleElement.style.borderRadius = style.borderRadius + 'px';
    titleElement.style.position = 'relative';
    titleElement.style.display = 'inline-block';
    
    // 应用装饰样式
    switch (style.type) {
      case 'default':
        // 默认样式
        break;
        
        
      case 'gradient':
        titleElement.style.background = `linear-gradient(to right, ${style.primaryColor}, ${style.secondaryColor})`;
        break;
        
      case 'border-left':
        titleElement.style.borderLeft = `6px solid ${style.primaryColor}`;
        titleElement.style.paddingLeft = (style.padding + 10) + 'px';
        break;
        
      case 'border-bottom':
        titleElement.style.borderBottom = `3px solid ${style.primaryColor}`;
        break;
        
      case 'border-dashed':
        titleElement.style.border = `2px dashed ${style.primaryColor}`;
        break;
        
      case 'border-dotted':
        titleElement.style.border = `2px dotted ${style.primaryColor}`;
        break;
        
      case 'shadow':
        titleElement.style.textShadow = `2px 2px 4px ${style.primaryColor}`;
        break;
        
      case 'rounded':
        titleElement.style.background = style.primaryColor;
        titleElement.style.borderRadius = '20px';
        break;
        
      case 'underline-fancy':
        titleElement.style.borderBottom = `3px double ${style.primaryColor}`;
        break;
        
      case 'pattern':
        titleElement.style.background = `repeating-linear-gradient(45deg, ${style.primaryColor}, ${style.primaryColor} 10px, ${style.secondaryColor} 10px, ${style.secondaryColor} 20px)`;
        break;
        
      case 'arrow-left':
        titleElement.style.background = style.primaryColor;
        titleElement.style.paddingLeft = '40px';
        titleElement.classList.add('title-arrow-left');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-right':
        titleElement.style.background = style.primaryColor;
        titleElement.style.paddingRight = '40px';
        titleElement.classList.add('title-arrow-right');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
      case 'arrow-both':
        titleElement.style.background = style.primaryColor;
        titleElement.style.paddingLeft = '40px';
        titleElement.style.paddingRight = '40px';
        titleElement.classList.add('title-arrow-both');
        titleElement.style.setProperty('--arrow-color', style.primaryColor);
        break;
        
    }
    
    // 恢复用户宽度设置
    if (userWidth && userWidth > 0) {
      titleElement.style.setProperty('width', userWidth + 'px', 'important');
      titleElement.style.setProperty('max-width', userWidth + 'px', 'important');
      titleElement.style.setProperty('min-width', userWidth + 'px', 'important');
    }
    
    console.log('✅ 集成样式应用完成');
  };
  
  // 5. 修改区域设置面板生成函数，添加样式控件
  const originalCreateSectionPanel = window.createSectionPanel;
  if (originalCreateSectionPanel) {
    window.createSectionPanel = function(section) {
      let panelHTML = originalCreateSectionPanel.call(this, section);
      
      // 在面板中添加样式控件
      const styleControls = createIntegratedStyleControls(section.id);
      
      // 在标题框宽度控件后插入样式控件
      const insertPoint = panelHTML.indexOf('</div>', panelHTML.indexOf('标题框宽度'));
      if (insertPoint !== -1) {
        panelHTML = panelHTML.slice(0, insertPoint + 6) + styleControls + panelHTML.slice(insertPoint + 6);
      }
      
      return panelHTML;
    };
  }
  
  // 6. 禁用原有的实时编辑面板
  window.openSectionTitleStyleEditor = function(sectionId) {
    console.log('📌 标题样式编辑已集成到区域设置面板中');
    console.log('请使用右侧区域设置面板中的"标题装饰样式"控件');
    
    // 打开区域设置面板
    if (typeof showSectionPanel === 'function') {
      showSectionPanel(sectionId);
    }
  };
  
  console.log('✅ 实时编辑功能已成功整合到区域设置面板');
}

// 测试集成样式功能
function testIntegratedStyles(sectionId) {
  console.log('🧪 测试集成样式功能');
  
  const testStyles = [
    { type: 'arrow-left', primaryColor: '#ff6b6b' },
    { type: 'gradient', primaryColor: '#667eea', secondaryColor: '#764ba2' },
    { type: 'border-left', primaryColor: '#51cf66' }
  ];
  
  testStyles.forEach((testStyle, index) => {
    setTimeout(() => {
      console.log(`测试样式 ${index + 1}:`, testStyle);
      updateIntegratedTitleStyle(sectionId, 'type', testStyle.type);
      updateIntegratedTitleStyle(sectionId, 'primaryColor', testStyle.primaryColor);
      if (testStyle.secondaryColor) {
        updateIntegratedTitleStyle(sectionId, 'secondaryColor', testStyle.secondaryColor);
      }
    }, index * 2000);
  });
}

// 暴露到全局
window.integrateStyleIntoSectionPanel = integrateStyleIntoSectionPanel;
window.testIntegratedStyles = testIntegratedStyles;

// 立即执行整合
integrateStyleIntoSectionPanel();

// 复制内容框功能
function duplicateContentBox(sectionId) {
  const section = contentSections.find(s => s.id === sectionId);
  if (!section) {
    console.error('找不到区域:', sectionId);
    return;
  }
  
  const sectionElement = document.querySelector(`[data-id="${sectionId}"]`);
  if (!sectionElement) {
    console.error('找不到DOM元素:', sectionId);
    return;
  }
  
  // 查找现有的内容框作为模板
  const existingTextElement = sectionElement.querySelector('.text');
  if (!existingTextElement) {
    console.error('找不到内容框模板');
    return;
  }
  
  // 创建新的内容框，完全复制现有的
  const newTextElement = existingTextElement.cloneNode(true);
  
  // 生成唯一ID
  const newId = `text_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  newTextElement.setAttribute('data-text-id', newId);
  
  // 添加复制内容框标识
  newTextElement.setAttribute('data-copied-text', 'true');
  
  // 清空内容并设置默认文本
  newTextElement.textContent = '新增内容框 - 点击编辑';
  
  // 保持原有的样式
  newTextElement.className = 'text';
  
  // 添加编辑功能
  newTextElement.contentEditable = true;
  newTextElement.setAttribute('data-placeholder', '点击编辑文本内容');
  
  // 添加编辑事件
  newTextElement.addEventListener('input', function() {
    // 可以在这里保存内容到数据中
    console.log('内容已更新:', this.textContent);
  });
  
  newTextElement.addEventListener('click', function(e) {
    e.stopPropagation();
    this.focus();
  });
  
  newTextElement.addEventListener('blur', function() {
    // 失去焦点时的处理
    if (this.textContent.trim() === '') {
      this.textContent = '新增内容框 - 点击编辑';
    }
  });
  
  // 添加删除按钮
  const deleteButton = document.createElement('button');
  deleteButton.className = 'text-delete-btn';
  deleteButton.innerHTML = '×';
  deleteButton.title = '删除内容框';
  deleteButton.style.cssText = `
    position: absolute;
    top: -8px;
    right: -8px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #ff4757;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 14px;
    line-height: 1;
    display: none;
    z-index: 1000;
    transition: all 0.2s ease;
  `;
  
  deleteButton.addEventListener('click', function(e) {
    e.stopPropagation();
    newTextElement.remove();
    console.log('删除内容框:', newId);
  });
  
  // 创建容器来包装内容框和删除按钮
  const container = document.createElement('div');
  container.className = 'text-container';
  container.style.cssText = `
    position: relative;
    margin: 10px 0;
    padding: 0;
    border: none;
    border-radius: 4px;
    background-color: transparent;
    transition: all 0.3s ease;
  `;
  
  // 显示/隐藏删除按钮
  container.addEventListener('mouseenter', function() {
    deleteButton.style.display = 'block';
  });
  
  container.addEventListener('mouseleave', function() {
    deleteButton.style.display = 'none';
  });
  
  // 组装元素
  container.appendChild(newTextElement);
  container.appendChild(deleteButton);
  
  // 将新内容框插入到现有内容框之后
  existingTextElement.parentNode.insertBefore(container, existingTextElement.nextSibling);
  
  console.log('复制内容框成功:', newId);
  
  // 自动聚焦到新内容框
  setTimeout(() => {
    newTextElement.focus();
    // 选中所有文本以便用户直接输入
    const range = document.createRange();
    range.selectNodeContents(newTextElement);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }, 100);
}

// 复制内容框功能

// ===== 预览缩放：整页 / 适应宽度 / 100% =====
// 画布用 CSS zoom 缩小显示；拖拽代码里的鼠标位移会除以 __cz() 换算回画布像素；
// 导出时（html2canvas 调用期间）临时恢复 100%，导出结果不受影响。
function __cz() { return window.__canvasZoom || 1; }
(function setupPreviewZoom() {
  var KEY = 'h5tool.previewMode';
  var mode = 'fit'; // 默认适应宽度，右侧页面导航显示整页全貌
  try { mode = localStorage.getItem(KEY) || 'fit'; } catch (e) {}
  if (['overview', 'fit', 'actual'].indexOf(mode) < 0) mode = 'fit';
  var exporting = 0;

  function canvasWidth() {
    var c = document.getElementById('canvas');
    return (c && parseInt(c.style.width, 10)) || 1125;
  }

  function apply() {
    var wrap = document.querySelector('.canvas-wrapper');
    var canvas = document.getElementById('canvas');
    if (!wrap || !canvas) return;
    var m = exporting ? 'actual' : mode;
    wrap.classList.toggle('preview-overview', m === 'overview');
    var z = 1;
    var availW = wrap.clientWidth - 32;
    if (m === 'fit') {
      z = Math.min(1, availW / canvasWidth());
    } else if (m === 'overview') {
      var fullH = Math.max(canvas.offsetHeight, canvas.scrollHeight) || 1;
      var availH = wrap.clientHeight - 32;
      z = Math.min(1, availW / canvasWidth(), availH / fullH);
    }
    z = Math.max(0.05, z);
    window.__canvasZoom = z;
    wrap.style.setProperty('--canvas-zoom', z);
    var label = document.getElementById('zoomLabel');
    if (label) label.textContent = Math.round(z * 100) + '%';
    document.querySelectorAll('.zoom-mode-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    var hint = document.getElementById('overviewHint');
    if (hint) hint.style.display = (m === 'overview') ? '' : 'none';
  }

  function setMode(next) {
    mode = next;
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    apply();
  }
  window.setPreviewMode = setMode;
  window.togglePreviewZoom = function () { setMode(mode === 'fit' ? 'actual' : 'fit'); };
  window.applyPreviewZoom = apply;

  // 整页模式下：点击画布任意位置 → 切到“适应宽度”并滚动到该位置；不触发编辑
  function inOverview() { return !exporting && mode === 'overview'; }
  ['mousedown', 'click', 'dblclick'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (!inOverview()) return;
      var canvas = document.getElementById('canvas');
      if (!canvas || !canvas.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (type !== 'click') return;
      var rect = canvas.getBoundingClientRect();
      var contentY = (e.clientY - rect.top) / __cz();
      setMode('fit');
      function jump() {
        var wrap = document.querySelector('.canvas-wrapper');
        if (canvas.scrollHeight > canvas.clientHeight + 1) {
          canvas.scrollTop = Math.max(0, contentY - canvas.clientHeight / 2);
        } else {
          wrap.scrollTop = Math.max(0, contentY * __cz() - wrap.clientHeight / 2);
        }
      }
      setTimeout(jump, 60);
      setTimeout(jump, 250);
    }, true);
  });

  if (typeof window.html2canvas === 'function') {
    var original = window.html2canvas;
    window.__html2canvasRaw = original;
    window.html2canvas = function () {
      // 导出前取消选中、结束文字编辑，避免选中框/虚线框出现在导出图里
      if (typeof window.clearQuickSelection === 'function') window.clearQuickSelection();
      if (typeof clearInlineEdit === 'function') { try { clearInlineEdit(); } catch (e) {} }
      exporting++;
      apply();
      var result;
      try {
        result = original.apply(this, arguments);
      } catch (err) {
        exporting--; apply();
        throw err;
      }
      Promise.resolve(result).catch(function () {}).then(function () { exporting--; apply(); });
      return result;
    };
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () { scheduled = false; apply(); });
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', function () { setTimeout(apply, 300); setTimeout(apply, 1500); });
  var wrapEl = document.querySelector('.canvas-wrapper');
  if (wrapEl && window.ResizeObserver) new ResizeObserver(schedule).observe(wrapEl);
  var canvasEl = document.getElementById('canvas');
  if (canvasEl) {
    new MutationObserver(schedule).observe(canvasEl, { attributes: true, attributeFilter: ['style'], childList: true });
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(canvasEl);
  }
  apply();
})();

// 统一导出入口：按下拉框选择的格式导出
function exportSelected() {
  var sel = document.getElementById('exportFormat');
  var fmt = sel ? sel.value : 'png';
  if (fmt === 'hq') return exportHighQualityImage();
  if (fmt === 'jpeg') return exportJPEGImage();
  return exportImage();
}


// 加载完成后把页面和左侧面板都回到顶部
window.addEventListener('load', function () {
  setTimeout(function () {
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    var cp = document.querySelector('.control-panel');
    if (cp) cp.scrollTop = 0;
  }, 300);
});

// ===== 页面导航（整页缩略图）=====
// 编辑区保持“适应宽度”，右侧常驻整页缩略图，蓝框表示当前看到的位置；点击/拖动缩略图即可跳转。
// 缩略图在内容变化后 1.5 秒自动刷新，直接调用原始 html2canvas，不影响预览缩放。
(function setupPageNavigator() {
  var nav = document.getElementById('pageNavigator');
  var body = document.getElementById('navBody');
  var img = document.getElementById('navThumb');
  var vp = document.getElementById('navViewport');
  var loading = document.getElementById('navLoading');
  var canvas = document.getElementById('canvas');
  var wrap = document.querySelector('.canvas-wrapper');
  if (!nav || !body || !img || !vp || !canvas || !wrap) return;

  var busy = false, pending = false, timer = null, dragging = false, mouseDown = false;

  function isOverview() { return wrap.classList.contains('preview-overview'); }
  function scroller() { return canvas.scrollHeight > canvas.clientHeight + 1 ? canvas : wrap; }

  function updateViewport() {
    nav.style.display = isOverview() ? 'none' : '';
    if (isOverview() || !img.naturalHeight || !img.clientHeight) { vp.style.display = 'none'; return; }
    var s = scroller();
    var H = s.scrollHeight || 1;
    var ih = img.clientHeight;
    vp.style.display = '';
    vp.style.left = img.offsetLeft + 'px';
    vp.style.width = img.clientWidth + 'px';
    vp.style.top = (img.offsetTop + s.scrollTop / H * ih) + 'px';
    vp.style.height = Math.max(10, Math.min(ih, s.clientHeight / H * ih)) + 'px';
  }
  var vpScheduled = false;
  function scheduleViewport() {
    if (vpScheduled) return;
    vpScheduled = true;
    requestAnimationFrame(function () { vpScheduled = false; updateViewport(); });
  }

  function jumpTo(clientY) {
    var rect = img.getBoundingClientRect();
    if (!rect.height) return;
    var ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    var s = scroller();
    s.scrollTop = Math.max(0, ratio * s.scrollHeight - s.clientHeight / 2);
    updateViewport();
  }

  body.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    dragging = true;
    jumpTo(e.clientY);
    e.preventDefault();
    e.stopPropagation();
  });
  document.addEventListener('mousemove', function (e) { if (dragging) jumpTo(e.clientY); });
  document.addEventListener('mouseup', function () { dragging = false; });
  body.addEventListener('click', function (e) { e.stopPropagation(); });

  function render() {
    var raw = window.__html2canvasRaw || window.html2canvas;
    if (typeof raw !== 'function') return;
    if (busy) { pending = true; return; }
    if (mouseDown) { schedule(800); return; } // 正在拖拽编辑时先不截图
    busy = true;
    if (!img.src) loading.style.display = '';
    var w = parseInt(canvas.style.width, 10) || 1125;
    var fullH = Math.max(canvas.scrollHeight, canvas.offsetHeight);
    if (isOverview()) fullH = Math.max(fullH, Math.round(canvas.getBoundingClientRect().height / (window.__canvasZoom || 1)));
    raw(canvas, {
      scale: 220 / w,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: w,
      height: fullH,
      windowWidth: w + 40,
      windowHeight: fullH + 40,
      scrollX: 0,
      scrollY: 0,
      onclone: function (doc) {
        var w2 = doc.querySelector('.canvas-wrapper');
        if (w2) {
          w2.style.setProperty('--canvas-zoom', '1');
          w2.style.height = 'auto';
          w2.style.overflow = 'visible';
          w2.classList.remove('preview-overview');
        }
        var c = doc.getElementById('canvas');
        if (c) {
          c.style.setProperty('zoom', '1', 'important');
          c.style.setProperty('height', fullH + 'px', 'important');
          c.style.setProperty('max-height', 'none', 'important');
          c.style.setProperty('overflow', 'visible', 'important');
          c.style.setProperty('align-self', 'flex-start', 'important');
        }
        doc.querySelectorAll('.edit-controls, .drag-handle, .resize-handle, .background-crop-handle, .image-resize-handles')
          .forEach(function (el) { el.style.display = 'none'; });
        doc.querySelectorAll('.qt-selected').forEach(function (el) { el.classList.remove('qt-selected'); });
        doc.querySelectorAll('[contenteditable="true"]').forEach(function (el) { el.setAttribute('contenteditable', 'false'); });
      }
    }).then(function (cv) {
      img.src = cv.toDataURL('image/jpeg', 0.75);
    }).catch(function (err) {
      console.warn('页面导航缩略图生成失败:', err);
    }).then(function () {
      busy = false;
      loading.style.display = 'none';
      if (pending) { pending = false; schedule(1500); }
    });
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(render, delay == null ? 1500 : delay);
  }
  window.refreshPageNavigator = function () { schedule(0); };

  img.addEventListener('load', updateViewport);
  canvas.addEventListener('scroll', scheduleViewport, { passive: true });
  wrap.addEventListener('scroll', scheduleViewport, { passive: true });
  window.addEventListener('resize', scheduleViewport);
  document.addEventListener('mousedown', function (e) { if (canvas.contains(e.target)) mouseDown = true; }, true);
  document.addEventListener('mouseup', function () { if (mouseDown) { mouseDown = false; schedule(); } }, true);
  if (window.ResizeObserver) new ResizeObserver(scheduleViewport).observe(wrap);
  new MutationObserver(function () { scheduleViewport(); schedule(); })
    .observe(canvas, { subtree: true, childList: true, characterData: true, attributes: true });
  new MutationObserver(scheduleViewport).observe(wrap, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', function () { schedule(1200); });
  updateViewport();
})();

// ===== AI 素材生成：ComfyUI 接入（初始形态）=====
// 现状：面板 + 设置保存 + 真实的连接测试 + API 客户端骨架。
// 待开发：把选中的工作流填入提示词/尺寸 → 提交 → 轮询结果 → 下载图片 → 插入画布（见 generateWithComfy 里的 TODO）。
var ComfyUIClient = (function () {
  var SETTINGS_KEY = 'h5tool.comfyui';

  function loadSettings() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch (e) {}
    return { endpoint: s.endpoint || 'http://127.0.0.1:8188', workflow: s.workflow || 'hero-bg' };
  }
  function saveSettings(patch) {
    var s = loadSettings();
    for (var k in patch) s[k] = patch[k];
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function base(endpoint) { return String(endpoint || loadSettings().endpoint).replace(/\/+$/, ''); }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('连接超时')); }, ms);
      promise.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  // GET /system_stats：确认服务在线，并读取版本和显卡信息
  function testConnection(endpoint) {
    return withTimeout(fetch(base(endpoint) + '/system_stats'), 5000).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  // POST /prompt：提交 API 格式的工作流，返回 prompt_id
  function queuePrompt(workflow, clientId) {
    return fetch(base() + '/prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: workflow, client_id: clientId || 'h5-layout-tool' })
    }).then(function (res) {
      if (!res.ok) throw new Error('提交失败 HTTP ' + res.status);
      return res.json();
    }).then(function (data) { return data.prompt_id; });
  }

  // GET /history/{id}：任务完成后返回输出图片列表
  function getHistory(promptId) {
    return fetch(base() + '/history/' + encodeURIComponent(promptId)).then(function (res) { return res.json(); });
  }

  // GET /view：输出图片地址
  function imageUrl(img) {
    return base() + '/view?filename=' + encodeURIComponent(img.filename) +
      '&subfolder=' + encodeURIComponent(img.subfolder || '') + '&type=' + encodeURIComponent(img.type || 'output');
  }

  return {
    loadSettings: loadSettings,
    saveSettings: saveSettings,
    testConnection: testConnection,
    queuePrompt: queuePrompt,
    getHistory: getHistory,
    imageUrl: imageUrl
  };
})();
window.ComfyUIClient = ComfyUIClient;

(function setupComfyPanel() {
  var customWorkflow = null;

  function $(id) { return document.getElementById(id); }

  function setStatus(state, text) {
    var dot = $('comfyStatusDot'), label = $('comfyStatusText');
    if (dot) dot.className = 'comfy-dot' + (state ? ' ' + state : '');
    if (label) label.textContent = text;
  }

  window.openComfyPanel = function () {
    var s = ComfyUIClient.loadSettings();
    $('comfyEndpoint').value = s.endpoint;
    $('comfyWorkflow').value = s.workflow;
    var canvas = document.getElementById('canvas');
    if (!$('comfyWidth').value) $('comfyWidth').value = (canvas && parseInt(canvas.style.width, 10)) || 1125;
    $('comfyBackdrop').classList.add('open');
    $('comfyPanel').classList.add('open');
  };
  window.closeComfyPanel = function () {
    $('comfyBackdrop').classList.remove('open');
    $('comfyPanel').classList.remove('open');
  };

  window.testComfyConnection = function () {
    var endpoint = $('comfyEndpoint').value.trim() || 'http://127.0.0.1:8188';
    ComfyUIClient.saveSettings({ endpoint: endpoint });
    var out = $('comfyConnResult');
    out.className = 'comfy-result';
    out.textContent = '正在连接…';
    setStatus('pending', '连接中…');
    ComfyUIClient.testConnection(endpoint).then(function (stats) {
      var ver = stats && stats.system && (stats.system.comfyui_version || stats.system.python_version) || '';
      var gpu = stats && stats.devices && stats.devices[0] && stats.devices[0].name || '';
      out.className = 'comfy-result ok';
      out.textContent = '已连接' + (ver ? ' · 版本 ' + ver : '') + (gpu ? ' · ' + gpu : '');
      setStatus('ok', '已连接 ' + endpoint.replace(/^https?:\/\//, ''));
    }).catch(function (err) {
      out.className = 'comfy-result err';
      out.textContent = '连接失败：' + (err && err.message ? err.message : err) + '。请确认 ComfyUI 已启动，并带上 --enable-cors-header 参数。';
      setStatus('err', '未连接');
    });
  };

  window.generateWithComfy = function () {
    // TODO（下一步）：
    // 1. 取工作流：预设模板或导入的 customWorkflow（API 格式 JSON）
    // 2. 把提示词、宽高写入对应节点（CLIPTextEncode / EmptyLatentImage）
    // 3. ComfyUIClient.queuePrompt(workflow) → 轮询 ComfyUIClient.getHistory(id)
    // 4. 拿到输出图片 → ComfyUIClient.imageUrl(img) → 按“生成后”选项插入画布
    var msg = $('comfyConnResult');
    msg.className = 'comfy-result';
    msg.textContent = '生成功能开发中：接口与面板已预留，下一步接入工作流提交与结果回填。';
  };

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'comfyWorkflow') ComfyUIClient.saveSettings({ workflow: e.target.value });
    if (e.target && e.target.id === 'comfyWorkflowFile') {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          customWorkflow = JSON.parse(reader.result);
          var nodes = Object.keys(customWorkflow).length;
          $('comfyWorkflowInfo').textContent = '已导入 ' + file.name + '（' + nodes + ' 个节点）';
          $('comfyWorkflow').value = 'custom';
          ComfyUIClient.saveSettings({ workflow: 'custom' });
        } catch (err) {
          customWorkflow = null;
          $('comfyWorkflowInfo').textContent = '不是有效的 JSON 文件';
        }
      };
      reader.readAsText(file);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && $('comfyPanel') && $('comfyPanel').classList.contains('open')) window.closeComfyPanel();
  });

  setStatus('', '未连接');
})();

// ===== 自动保存 + 撤销/重做 =====
// 快照 = 数据模型（区域、H5图片、浮动图片、计数器、画布宽度）+ StateManager 记录的各区域 DOM 状态。
// 恢复时走原有的 renderContent / renderGlobalImages 流程重新渲染。
// 大图片（data: URL）在快照里只存一份引用，避免撤销历史占用过多内存；
// 自动保存到 IndexedDB（容量比 localStorage 大，用户上传的图片也能存下）。
(function setupHistoryAndAutosave() {
  var MAX_HISTORY = 50;
  var DB_NAME = 'h5tool', STORE = 'kv', SAVE_KEY = 'current';

  var assets = new Map();      // dataURL -> id
  var assetById = new Map();   // id -> dataURL
  var assetSeq = 0;
  var stack = [], index = -1;
  var restoring = false, mouseDown = false, timer = null, saveTimer = null, ready = false;

  function $(id) { return document.getElementById(id); }

  // ---------- 序列化 ----------
  function internReplacer(key, value) {
    if (typeof value === 'string' && value.length > 2000 && value.slice(0, 5) === 'data:') {
      var id = assets.get(value);
      if (id == null) { id = ++assetSeq; assets.set(value, id); assetById.set(id, value); }
      return '@@asset:' + id;
    }
    return value;
  }
  function assetReviver(key, value) {
    if (typeof value === 'string' && value.slice(0, 8) === '@@asset:') {
      var v = assetById.get(Number(value.slice(8)));
      return v != null ? v : '';
    }
    return value;
  }

  function collectDomStates() {
    var dom = {};
    if (!window.StateManager || typeof StateManager.saveSectionState !== 'function') return dom;
    document.querySelectorAll('#canvas [data-id]').forEach(function (el) {
      var id = el.getAttribute('data-id');
      if (!id || dom[id]) return;
      try {
        dom[id] = StateManager.saveSectionState(el);
        // 只记录真正设置过的高度；自然高度不记录，避免恢复时把区域锁成固定高度
        dom[id].height = el.style.height || '';
      } catch (e) {}
    });
    return dom;
  }

  function serialize() {
    var canvas = $('canvas');
    var state = {
      v: 1,
      contentSections: contentSections,
      globalImages: globalImages,
      floatingImages: floatingImages,
      imageCounter: imageCounter,
      sectionCounter: sectionCounter,
      canvasWidth: (canvas && parseInt(canvas.style.width, 10)) || 1125,
      dom: collectDomStates()
    };
    return JSON.stringify(state, internReplacer);
  }

  // ---------- 恢复 ----------
  function restore(json) {
    var s = JSON.parse(json, assetReviver);
    var keepSelection = typeof window.getQuickSelection === 'function' ? window.getQuickSelection() : null;
    restoring = true;
    clearTimeout(timer);
    try {
      contentSections = s.contentSections || [];
      globalImages = s.globalImages || [];
      floatingImages = s.floatingImages || [];
      imageCounter = s.imageCounter || 0;
      sectionCounter = s.sectionCounter || 0;

      var canvas = $('canvas');
      var curW = (canvas && parseInt(canvas.style.width, 10)) || 1125;
      if (s.canvasWidth && s.canvasWidth !== curW && $('canvasWidth')) {
        $('canvasWidth').value = s.canvasWidth;
        updateCanvas();
      }

      document.querySelectorAll('.floating-image').forEach(function (el) { el.remove(); });

      // renderContent 会先保存“当前”DOM 状态再恢复；这里换成快照里的状态
      var origSave = StateManager.saveAllStates;
      var domStates = s.dom || {};
      StateManager.saveAllStates = function () {
        this.savedStates = JSON.parse(JSON.stringify(domStates));
        return this.savedStates;
      };
      try { renderContent(); } finally { StateManager.saveAllStates = origSave; }

      if (typeof renderGlobalImages === 'function') renderGlobalImages();
      floatingImages.forEach(function (img) {
        try { createFloatingImageElement(img); } catch (e) {}
      });
      if (typeof updateContentStats === 'function') updateContentStats();
    } catch (err) {
      console.error('恢复编辑状态失败:', err);
    }
    // 重新渲染后恢复原来的选中（元素还在的话）
    if (keepSelection && typeof window.quickSelect === 'function') {
      setTimeout(function () {
        try { window.quickSelect(keepSelection.kind, keepSelection.id, keepSelection.sectionId); } catch (e) {}
        document.dispatchEvent(new CustomEvent('h5:restored'));
      }, 60);
    }
    // StateManager 的恢复是异步的，等它完成后把“当前快照”校准为渲染后的实际状态
    setTimeout(function () {
      if (index >= 0) stack[index] = serialize();
      restoring = false;
      updateButtons();
      scheduleSave();
    }, 1200);
  }

  // ---------- 历史记录 ----------
  function capture() {
    clearTimeout(timer);
    timer = null;
    if (!ready || restoring) return;
    var json;
    try { json = serialize(); } catch (e) { return; }
    if (json === stack[index]) return;
    stack = stack.slice(0, index + 1);
    stack.push(json);
    if (stack.length > MAX_HISTORY) stack.shift();
    index = stack.length - 1;
    updateButtons();
    scheduleSave();
  }
  function scheduleCapture() {
    if (!ready || restoring) return;
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (mouseDown) { scheduleCapture(); return; }
      capture();
    }, 700);
  }

  function undo() {
    if (timer) capture(); // 先把刚才还没记录的改动记下来
    if (restoring || index <= 0) return;
    index--;
    restore(stack[index]);
    updateButtons();
    toast('已撤销');
  }
  function redo() {
    if (restoring || index >= stack.length - 1) return;
    index++;
    restore(stack[index]);
    updateButtons();
    toast('已重做');
  }
  window.undoEdit = undo;
  window.redoEdit = redo;

  function updateButtons() {
    if ($('undoBtn')) $('undoBtn').disabled = !(index > 0);
    if ($('redoBtn')) $('redoBtn').disabled = !(index < stack.length - 1);
  }

  // ---------- IndexedDB 自动保存 ----------
  function openDB() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('浏览器不支持 IndexedDB'));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function dbOp(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var r = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(r && r.result); db.close(); };
        tx.onerror = function () { reject(tx.error); db.close(); };
      });
    });
  }

  function setSaveStatus(text, cls) {
    var el = $('saveStatus');
    if (!el) return;
    el.textContent = text;
    el.className = 'save-status' + (cls ? ' ' + cls : '');
  }

  function scheduleSave() {
    if (!ready) return;
    setSaveStatus('保存中…', 'pending');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 800);
  }
  function saveNow() {
    var json = stack[index];
    if (!json) return;
    var used = {};
    json.replace(/"@@asset:(\d+)"/g, function (m, id) { used[id] = assetById.get(Number(id)); return m; });
    var record = { savedAt: Date.now(), json: json, assets: used };
    dbOp('readwrite', function (store) { return store.put(record, SAVE_KEY); }).then(function () {
      var t = new Date(record.savedAt);
      setSaveStatus('已自动保存 ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'), 'ok');
    }).catch(function (err) {
      console.warn('自动保存失败:', err);
      setSaveStatus('自动保存失败', 'err');
    });
  }
  function loadSaved() {
    return dbOp('readonly', function (store) { return store.get(SAVE_KEY); }).catch(function () { return null; });
  }

  window.resetToDefault = function () {
    if (!confirm('确定要清空当前编辑，恢复为默认模板吗？此操作会删除自动保存的内容。')) return;
    clearTimeout(saveTimer);
    ready = false;
    dbOp('readwrite', function (store) { return store.delete(SAVE_KEY); })
      .catch(function () {})
      .then(function () { location.reload(); });
  };

  // ---------- 提示 ----------
  var toastTimer = null;
  function toast(text, actionLabel, action) {
    var el = $('historyToast');
    if (!el) return;
    el.innerHTML = '';
    var span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);
    if (actionLabel) {
      var b = document.createElement('button');
      b.textContent = actionLabel;
      b.onclick = function () { el.classList.remove('show'); action(); };
      el.appendChild(b);
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, actionLabel ? 8000 : 1600);
  }

  // ---------- 事件 ----------
  function isTextField(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }
  document.addEventListener('keydown', function (e) {
    var mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    var k = (e.key || '').toLowerCase();
    if (k !== 'z' && k !== 'y') return;
    if (isTextField(document.activeElement)) return; // 正在打字时交给浏览器自带的文字撤销
    e.preventDefault();
    if (k === 'y' || (k === 'z' && e.shiftKey)) redo(); else undo();
  });
  document.addEventListener('mousedown', function () { mouseDown = true; }, true);
  document.addEventListener('mouseup', function () {
    if (!mouseDown) return;
    mouseDown = false;
    scheduleCapture();
  }, true);
  document.addEventListener('input', scheduleCapture, true);
  document.addEventListener('change', function (e) {
    if (e.target && String(e.target.id || '').indexOf('comfy') === 0) return;
    scheduleCapture();
  }, true);
  window.addEventListener('beforeunload', function () { if (timer) capture(); });

  function start() {
    var canvas = $('canvas');
    if (canvas) {
      new MutationObserver(scheduleCapture).observe(canvas, { subtree: true, childList: true, characterData: true, attributes: true });
    }
    loadSaved().then(function (rec) {
      ready = true;
      if (rec && rec.json) {
        assetById.clear(); assets.clear();
        Object.keys(rec.assets || {}).forEach(function (id) {
          var n = Number(id), v = rec.assets[id];
          if (v == null) return;
          assetById.set(n, v); assets.set(v, n);
          if (n > assetSeq) assetSeq = n;
        });
        stack = [rec.json];
        index = 0;
        restore(rec.json);
        var t = new Date(rec.savedAt || Date.now());
        setSaveStatus('已恢复', 'ok');
        toast('已恢复上次的编辑（' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' +
          String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + '）',
          '恢复默认模板', window.resetToDefault);
      } else {
        stack = [serialize()];
        index = 0;
        setSaveStatus('编辑会自动保存', '');
      }
      updateButtons();
    });
  }
  // 等原有的初始化流程（含多个延时步骤）跑完再开始记录
  window.addEventListener('load', function () { setTimeout(start, 2500); });
})();


// ===== 图层面板：开关按钮 / 关闭按钮 / Esc / 点击外部关闭 =====
(function setupLayerPanelClosing() {
  function panel() { return document.getElementById('integratedLayerPanel'); }
  function isOpen() { var p = panel(); return !!(p && p.classList.contains('show')); }
  function syncBtn() {
    var btn = document.getElementById('layerPanelToggleBtn');
    if (btn) btn.classList.toggle('active', isOpen());
  }
  window.toggleLayerPanel = function () {
    if (isOpen()) hideLayerPanel(); else showLayerPanel();
    syncBtn();
  };
  var p = panel();
  if (p && window.MutationObserver) new MutationObserver(syncBtn).observe(p, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) hideLayerPanel();
  });
  // 点击面板和开关按钮以外的地方关闭；画布上的图层/图片点击不关闭（方便边选边看属性）
  document.addEventListener('mousedown', function (e) {
    if (!isOpen()) return;
    var t = e.target;
    if (t.closest('#integratedLayerPanel') || t.closest('#layerPanelToggleBtn') || t.closest('#canvas')) return;
    hideLayerPanel();
  }, true);
})();

// ===== 直接点击编辑 + 浮动工具条 =====
// 文字：直接点击就能改，不需要先开“区域布局模式”。浮动条提供“区域样式”和“完成”。
// 图片：点击选中后在上方出现一排带文字的工具（换图 / AI 生成 / 设置 / 删除 …），
// 工具条放在画布外面，不会随预览缩放变小。
(function setupDirectEditing() {
  var TEXT_SEL = '.hero-title, .hero-subtitle, .content-title, .text, .table';
  var IMG_SEL = '.global-image-container, .floating-image';
  var bar = document.createElement('div');
  bar.className = 'quick-toolbar';
  bar.setAttribute('role', 'toolbar');
  document.body.appendChild(bar);

  var current = null; // { kind: 'text'|'global'|'floating', el, id, sectionId }
  var dragging = false;

  function inCanvas(el) { var c = document.getElementById('canvas'); return !!(c && el && c.contains(el)); }
  function overview() { var w = document.querySelector('.canvas-wrapper'); return !!(w && w.classList.contains('preview-overview')); }

  // ---------- 工具条 ----------
  function button(label, title, onClick, extraClass) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (title) b.title = title;
    if (extraClass) b.className = extraClass;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); onClick(); });
    return b;
  }
  function sep() { var s = document.createElement('span'); s.className = 'qt-sep'; return s; }

  function render() {
    bar.innerHTML = '';
    if (!current) return;
    if (current.kind === 'text') {
      var tag = document.createElement('span');
      tag.className = 'qt-label';
      tag.textContent = '正在编辑文字';
      bar.appendChild(tag);
      bar.appendChild(sep());
      bar.appendChild(button('完成', '结束编辑（Esc）', finishText, 'qt-primary'));
    } else {
      bar.appendChild(button('换图', '用本地图片替换', replaceImage));
      bar.appendChild(button('✦ AI 生成', '用 ComfyUI 生成新图片替换', openAI, 'qt-ai'));
      if (current.kind === 'floating') {
        bar.appendChild(button('置顶', '移到最上层', function () { handleBringFrontBtnClick(current.id); }));
        bar.appendChild(button('置底', '移到最下层', function () { handleSendBackBtnClick(current.id); }));
      }
      bar.appendChild(sep());
      bar.appendChild(button('删除', '删除这张图片（可撤销）', deleteImage, 'qt-danger'));
    }
  }

  function position() {
    if (!current || !current.el || !document.body.contains(current.el) || dragging || overview()) {
      bar.classList.remove('show');
      return;
    }
    var r = current.el.getBoundingClientRect();
    var wrap = document.querySelector('.canvas-wrapper');
    var bounds = wrap ? wrap.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
    // 元素完全滚出可视区时隐藏
    if (r.bottom < bounds.top || r.top > bounds.bottom) { bar.classList.remove('show'); return; }
    bar.classList.add('show');
    var bw = bar.offsetWidth, bh = bar.offsetHeight, gap = 8;
    var visTop = Math.max(bounds.top, 0), visBottom = Math.min(bounds.bottom, window.innerHeight);
    var visLeft = Math.max(bounds.left, 0), visRight = Math.min(bounds.right, window.innerWidth);
    // 窄屏时属性面板是盖在画布上的抽屉，工具条要避开它
    var insp = document.getElementById('inspector');
    if (insp && getComputedStyle(insp).position === 'absolute' && getComputedStyle(insp).display !== 'none') {
      visRight = Math.min(visRight, insp.getBoundingClientRect().left - 8);
    }
    var top = r.top - bh - gap;                         // 优先放在元素上方
    if (top < visTop + 4) top = Math.max(visTop + 8, r.top + 8); // 上方没空间：放进元素顶部（很高的元素会贴在可视区顶部）
    top = Math.min(top, visBottom - bh - 8);
    var left = r.left + r.width / 2 - bw / 2;
    left = Math.max(visLeft + 4, Math.min(left, visRight - bw - 4));
    bar.style.top = Math.round(top) + 'px';
    bar.style.left = Math.round(left) + 'px';
  }
  var posScheduled = false;
  function schedulePosition() {
    if (posScheduled) return;
    posScheduled = true;
    requestAnimationFrame(function () { posScheduled = false; position(); });
  }

  function select(sel) {
    if (current && current.el && current.el !== (sel && sel.el)) current.el.classList.remove('qt-selected');
    var changed = !current || !sel || current.kind !== sel.kind || current.id !== sel.id;
    current = sel;
    if (current && current.kind !== 'text') current.el.classList.add('qt-selected');
    render();
    position();
    if (changed) document.dispatchEvent(new CustomEvent('qt:select', { detail: { kind: sel.kind, id: sel.id, sectionId: sel.sectionId } }));
  }
  function clear() {
    var had = !!current;
    if (current && current.el) current.el.classList.remove('qt-selected');
    current = null;
    bar.classList.remove('show');
    bar.innerHTML = '';
    if (had) document.dispatchEvent(new CustomEvent('qt:clear'));
  }
  window.clearQuickSelection = clear;
  window.finishQuickSelection = function () {
    if (current && current.kind === 'text') finishText(); else clear();
  };
  window.getQuickSelection = function () {
    return current ? { kind: current.kind, id: current.id, sectionId: current.sectionId } : null;
  };
  // 用代码选中（撤销后恢复选中、新加图片后自动选中）
  window.quickSelect = function (kind, id, sectionId) {
    if (kind === 'text') {
      var sectionEl = document.querySelector('#canvas [data-id="' + (sectionId || id) + '"]');
      var textEl = sectionEl && sectionEl.querySelector(TEXT_SEL);
      if (textEl) startText(textEl, null);
      return;
    }
    var el = document.getElementById(id);
    if (el && inCanvas(el)) select({ kind: kind, el: el, id: id });
  };

  // ---------- 文字 ----------
  function startText(textEl, e) {
    var sectionEl = textEl.closest('[data-id]');
    if (!sectionEl) return;
    var sectionId = sectionEl.getAttribute('data-id');
    var section = contentSections.find(function (s) { return s.id === sectionId; });
    if (!section) return;

    var alreadyEditing = textEl.isContentEditable || !!textEl.closest('[contenteditable="true"]');
    if (!alreadyEditing) {
      if (typeof clearInlineEdit === 'function') clearInlineEdit();
      try {
        if (section.type === 'hero') createHeroRealTimeEdit(sectionEl, section);
        else createSectionRealTimeEdit(sectionEl, section);
        if (section.type === 'incentive' && section.table) {
          var table = sectionEl.querySelector('.table');
          if (table && typeof makeTableEditable === 'function') makeTableEditable(table, section);
        }
      } catch (err) {
        console.warn('开启文字编辑失败:', err);
        return;
      }
      // 原本可编辑元素可能在重建后被替换，按位置重新取一次
      var fresh = e && document.elementFromPoint(e.clientX, e.clientY);
      var target = (fresh && fresh.closest && fresh.closest('[contenteditable="true"]')) ||
                   (textEl.isContentEditable ? textEl : sectionEl.querySelector('[contenteditable="true"]'));
      if (target && e) {
        target.focus();
        if (document.caretRangeFromPoint) {
          var range = document.caretRangeFromPoint(e.clientX, e.clientY);
          if (range && target.contains(range.startContainer)) {
            var s = window.getSelection();
            s.removeAllRanges();
            s.addRange(range);
          }
        }
      }
    }
    select({ kind: 'text', el: sectionEl.querySelector('[contenteditable="true"]') || textEl, id: sectionId, sectionId: sectionId });
  }
  function finishText() {
    if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
    if (typeof clearInlineEdit === 'function') clearInlineEdit();
    clear();
  }

  // ---------- 图片 ----------
  function imageData() {
    if (!current) return null;
    var list = current.kind === 'global' ? globalImages : floatingImages;
    return list.find(function (i) { return i.id === current.id; }) || null;
  }
  function replaceImage() {
    var sel = current;
    // 默认背景图有专门的替换流程（保持铺满、底部定位等参数）
    if (sel && (sel.id === 'default-top-background' || sel.id === 'default-bottom-background') &&
        typeof replaceDefaultBackgroundImage === 'function') {
      replaceDefaultBackgroundImage(sel.id);
      return;
    }
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = function () {
      var file = input.files && input.files[0];
      if (!file || !sel) return;
      var reader = new FileReader();
      reader.onload = function () {
        var list = sel.kind === 'global' ? globalImages : floatingImages;
        var data = list.find(function (i) { return i.id === sel.id; });
        if (data) { data.src = reader.result; data.originalName = file.name; }
        var el = document.getElementById(sel.id);
        var img = el && el.querySelector('img');
        if (img) img.src = reader.result;
        schedulePosition();
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }
  function openAI() {
    if (typeof openComfyPanel !== 'function') return;
    openComfyPanel();
    var target = current && current.kind === 'floating' ? 'floating' : 'global';
    var radio = document.querySelector('input[name="comfyTarget"][value="' + target + '"]');
    if (radio) radio.checked = true;
    var data = imageData();
    if (data) {
      var el = document.getElementById(data.id);
      var w = el ? Math.round(el.offsetWidth) : 0, h = el ? Math.round(el.offsetHeight) : 0;
      if (w && document.getElementById('comfyWidth')) document.getElementById('comfyWidth').value = w;
      if (h && document.getElementById('comfyHeight')) document.getElementById('comfyHeight').value = h;
    }
  }
  function deleteImage() {
    if (!current) return;
    var id = current.id, kind = current.kind;
    clear();
    if (kind === 'global') deleteGlobalImage(id);
    else if (typeof handleDeleteBtnClick === 'function') handleDeleteBtnClick(id);
    else deleteFloatingImage(id);
  }

  // ---------- 事件 ----------
  document.addEventListener('mousedown', function (e) {
    if (bar.contains(e.target)) { e.stopPropagation(); return; }
    if (!inCanvas(e.target) || overview()) return;
    var img = e.target.closest(IMG_SEL);
    var text = e.target.closest(TEXT_SEL);
    if (img && !text) dragging = true; // 拖拽期间先隐藏工具条
    bar.classList.remove('show');
  }, true);

  document.addEventListener('mouseup', function () {
    if (dragging) { dragging = false; schedulePosition(); }
  }, true);

  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return; // 代码触发的点击（如打开文件选择框）不影响选择
    if (bar.contains(e.target)) return;
    if (overview()) return;
    // 画布外的工具面板（区域设置、对话框、ComfyUI、图层面板等）里点击时保持当前选择
    if (!inCanvas(e.target)) {
      if (e.target.closest('.integrated-toolbar, .edit-dialog, .comfy-panel, .comfy-backdrop, #integratedLayerPanel, .control-panel, .preview-header, .page-navigator, .history-toast, .inspector')) return;
      if (current && current.kind === 'text') finishText(); else clear();
      return;
    }
    var text = e.target.closest(TEXT_SEL);
    if (text) { startText(text, e); return; }
    var img = e.target.closest(IMG_SEL);
    if (img && img.id) {
      if (current && current.kind === 'text') { if (typeof clearInlineEdit === 'function') clearInlineEdit(); }
      select({ kind: img.classList.contains('floating-image') ? 'floating' : 'global', el: img, id: img.id });
      return;
    }
    if (current && current.kind === 'text') finishText(); else clear();
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !current) return;
    if (current.kind === 'text') finishText(); else clear();
  });

  window.addEventListener('resize', schedulePosition);
  document.addEventListener('scroll', schedulePosition, true);
  if (window.ResizeObserver) {
    var w = document.querySelector('.canvas-wrapper');
    if (w) new ResizeObserver(schedulePosition).observe(w);
  }
  var canvasEl = document.getElementById('canvas');
  if (canvasEl) {
    new MutationObserver(function () {
      if (current && current.el && !document.body.contains(current.el)) {
        // 撤销/重新渲染后元素被替换：按 id 找回，找不到就取消选择
        var again = current.kind !== 'text' ? document.getElementById(current.id) : null;
        if (again) { current.el = again; again.classList.add('qt-selected'); } else { clear(); return; }
      }
      schedulePosition();
    }).observe(canvasEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class'] });
  }
})();

// ===== 右侧属性面板 =====
// 右侧固定宽度的一栏：没选中东西时显示“页面导航”，选中文字或图片时换成它的属性。
// 宽度不变，所以选中/取消选中时画布不会跳动缩放。
// - H5 图片：原“图片设置”搬到这里，常用项在前，其余收进“更多设置”
// - 文字：原“区域设置”面板放进这里，同样分“常用 / 更多设置”
// - 浮动图片：宽高、透明度、旋转、圆角等可直接调整
(function setupInspector() {
  var container = document.querySelector('.preview-container');
  var inspector = document.getElementById('inspector');
  var body = document.getElementById('inspectorBody');
  var title = document.getElementById('inspectorTitle');
  var empty = document.getElementById('inspectorEmpty');
  var imageSection = document.getElementById('imageSettingsSection');
  if (!container || !inspector || !body) return;

  var mode = null; // 'image' | 'text' | 'floating' | null
  var EMPTY_TEXT = '点画布里的文字或图片，这里会显示它的属性';
  var MORE_KEY = 'h5tool.inspectorMoreOpen';

  var floatingBox = document.createElement('div');
  floatingBox.className = 'insp-floating';
  floatingBox.style.display = 'none';
  body.appendChild(floatingBox);

  if (imageSection) {
    imageSection.style.display = 'none';
    body.appendChild(imageSection);
  }

  // 面板内的点击不要冒泡到 document，否则原有逻辑会当成“点了画布外面”而结束编辑
  ['click', 'mousedown'].forEach(function (t) {
    inspector.addEventListener(t, function (e) { e.stopPropagation(); });
  });

  function show(kind, heading) {
    mode = kind;
    title.textContent = heading;
    container.classList.add('inspecting');
    empty.style.display = 'none';
    if (imageSection) imageSection.style.display = kind === 'image' ? 'block' : 'none';
    floatingBox.style.display = kind === 'floating' ? 'block' : 'none';
    body.scrollTop = 0;
  }
  function hide() {
    mode = null;
    container.classList.remove('inspecting');
    if (imageSection) imageSection.style.display = 'none';
    floatingBox.style.display = 'none';
    if (typeof hideAllSectionToolbars === 'function') hideAllSectionToolbars();
    empty.textContent = EMPTY_TEXT;
    empty.style.display = '';
  }

  window.closeInspector = function () {
    if (typeof window.finishQuickSelection === 'function') window.finishQuickSelection();
    hide();
  };

  // ---------- 分组：常用 / 更多设置 ----------
  function moreOpen() { try { return localStorage.getItem(MORE_KEY) === '1'; } catch (e) { return false; } }
  function makeGroups(parent, beforeNode) {
    var common = document.createElement('div');
    common.className = 'insp-common';
    var more = document.createElement('details');
    more.className = 'insp-more';
    if (moreOpen()) more.open = true;
    var summary = document.createElement('summary');
    summary.textContent = '更多设置';
    more.appendChild(summary);
    more.addEventListener('toggle', function () {
      try { localStorage.setItem(MORE_KEY, more.open ? '1' : '0'); } catch (e) {}
    });
    if (beforeNode && beforeNode.parentNode !== parent) beforeNode = null;
    parent.insertBefore(common, beforeNode || null);
    parent.insertBefore(more, beforeNode || null);
    return { common: common, more: more };
  }
  function rank(text, order) {
    for (var i = 0; i < order.length; i++) if (text.indexOf(order[i]) >= 0) return i;
    return -1;
  }

  // H5 图片设置：常用 = 宽度、快速定位、左右顶满、图片顺序
  var IMAGE_COMMON = ['图片大小', '快速定位', '左右顶满', '图片顺序'];
  var IMAGE_RENAME = { '图片大小调整：': '宽度', '快速定位：': '对齐', '图片顺序：': '图层顺序（上移 / 下移）' };
  function regroupImagePanel() {
    var panel = imageSection && imageSection.querySelector('.image-settings-panel');
    if (!panel || panel.getAttribute('data-regrouped')) return;
    panel.setAttribute('data-regrouped', '1');
    panel.classList.add('insp-panel');
    var items = Array.prototype.slice.call(panel.querySelectorAll(':scope > .setting-item'));
    if (!items.length) return;
    var groups = makeGroups(panel, items[0]);
    var commons = [];
    items.forEach(function (item) {
      var label = (item.textContent || '').replace(/\s+/g, ' ').trim();
      var r = rank(label, IMAGE_COMMON);
      if (r >= 0) commons.push({ r: r, item: item }); else groups.more.appendChild(item);
      var lab = item.querySelector('label');
      if (lab && lab.children.length === 0 && IMAGE_RENAME[lab.textContent.trim()]) lab.textContent = IMAGE_RENAME[lab.textContent.trim()];
    });
    commons.sort(function (a, b) { return a.r - b.r; }).forEach(function (c) { groups.common.appendChild(c.item); });
    // “应用设置”按钮：各项本来就实时生效，收进更多里
    var apply = panel.querySelector(':scope > div > button[onclick^="applyGlobalImageSettings"]');
    if (apply && apply.parentElement) groups.more.appendChild(apply.parentElement);
  }

  // 文字/区域样式：常用 = 标题、副标题、内容、背景
  var TEXT_COMMON = ['主标题', '副标题', '标题', '内容', '背景'];
  var TEXT_MORE_FIRST = ['段落样式', '标题框宽度', '文字位置', 'Logo', 'QR Code', '操作'];
  function regroupSectionPanel(panel) {
    if (!panel || panel.getAttribute('data-regrouped')) return;
    panel.setAttribute('data-regrouped', '1');
    var groupsEls = Array.prototype.slice.call(panel.querySelectorAll('.toolbar-group'));
    if (!groupsEls.length) return;
    var groups = makeGroups(panel, panel.querySelector('.toolbar-row'));
    var commons = [];
    groupsEls.forEach(function (g) {
      var labelEl = g.querySelector('.toolbar-label');
      var label = labelEl ? labelEl.textContent.trim() : '';
      // 段落样式、位置等更细的设置放进“更多”
      var isDetail = rank(label, TEXT_MORE_FIRST) >= 0;
      var r = isDetail ? -1 : rank(label, TEXT_COMMON);
      if (r >= 0) commons.push({ r: r, g: g }); else groups.more.appendChild(g);
    });
    commons.sort(function (a, b) { return a.r - b.r; }).forEach(function (c) { groups.common.appendChild(c.g); });
    // 原来的空行容器去掉
    Array.prototype.slice.call(panel.querySelectorAll('.toolbar-row')).forEach(function (row) {
      if (!row.querySelector('*')) row.remove();
    });
  }

  function adoptSectionPanel() {
    var panel = document.querySelector('body > .integrated-toolbar');
    if (!panel) return false;
    body.appendChild(panel);
    regroupSectionPanel(panel);
    return true;
  }

  // ---------- 浮动图片属性 ----------
  function floatingData(id) { return (floatingImages || []).find(function (i) { return i.id === id; }); }
  function applyFloating(id) {
    var d = floatingData(id), el = document.getElementById(id);
    if (!d || !el) return;
    if (d.scaleX == null) d.scaleX = 1;
    if (d.scaleY == null) d.scaleY = 1;
    if (typeof applyImageStyles === 'function') applyImageStyles(el, d);
    var img = el.querySelector('img');
    if (img) img.style.borderRadius = (d.borderRadius || 0) + 'px';
    if (el.classList.contains('qt-selected')) el.classList.add('qt-selected');
  }
  function row(label, inputHTML) {
    return '<div class="insp-row"><label>' + label + '</label>' + inputHTML + '</div>';
  }
  function slider(key, min, max, step, value, unit) {
    return '<div class="insp-slider"><input type="range" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '">' +
      '<input type="number" data-key="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"><span>' + (unit || '') + '</span></div>';
  }
  function renderFloating(id) {
    var d = floatingData(id);
    if (!d) { floatingBox.innerHTML = '<div class="inspector-empty">找不到这张图片</div>'; return; }
    var w = Math.round(d.width || 200), h = Math.round(d.height || 150);
    var keep = d.keepRatio !== false;
    floatingBox.setAttribute('data-id', id);
    floatingBox.innerHTML =
      '<div class="insp-panel">' +
        '<div class="insp-common">' +
          row('宽度', slider('width', 20, 1500, 1, w, 'px')) +
          row('高度', slider('height', 20, 3000, 1, h, 'px')) +
          '<label class="insp-check"><input type="checkbox" data-key="keepRatio"' + (keep ? ' checked' : '') + '> 锁定宽高比</label>' +
          row('不透明度', slider('opacity', 0, 100, 1, Math.round((d.opacity == null ? 1 : d.opacity) * 100), '%')) +
          '<div class="insp-row"><label>图层</label><div class="insp-btns">' +
            '<button type="button" data-action="front">置顶</button><button type="button" data-action="back">置底</button>' +
          '</div></div>' +
        '</div>' +
        '<details class="insp-more"' + (moreOpen() ? ' open' : '') + '><summary>更多设置</summary>' +
          row('旋转', slider('rotation', -180, 180, 1, Math.round(d.rotation || 0), '°')) +
          row('圆角', slider('borderRadius', 0, 200, 1, Math.round(d.borderRadius || 0), 'px')) +
          row('水平位置 X', slider('x', -500, 1500, 1, Math.round(d.x || 0), 'px')) +
          row('垂直位置 Y', slider('y', -500, 6000, 1, Math.round(d.y || 0), 'px')) +
          '<label class="insp-check"><input type="checkbox" data-key="shadow"' + (d.shadow && d.shadow.enabled ? ' checked' : '') + '> 投影</label>' +
        '</details>' +
      '</div>';
    var more = floatingBox.querySelector('details');
    if (more) more.addEventListener('toggle', function () {
      try { localStorage.setItem(MORE_KEY, more.open ? '1' : '0'); } catch (e) {}
    });
  }
  function setFloating(id, key, raw, source) {
    var d = floatingData(id);
    if (!d) return;
    var v = Number(raw);
    if (key === 'keepRatio') { d.keepRatio = !!raw; return; }
    if (key === 'shadow') {
      d.shadow = d.shadow || { x: 0, y: 0, blur: 0, color: '#000000', opacity: 0.3 };
      d.shadow.enabled = !!raw;
      if (d.shadow.enabled && !d.shadow.blur) { d.shadow.x = 0; d.shadow.y = 8; d.shadow.blur = 24; d.shadow.color = 'rgba(0,0,0,0.35)'; }
    } else if (isNaN(v)) {
      return;
    } else if (key === 'opacity') {
      d.opacity = Math.max(0, Math.min(100, v)) / 100;
    } else if ((key === 'width' || key === 'height') && d.keepRatio !== false && d.width && d.height) {
      var ratio = d.width / d.height;
      if (key === 'width') { d.width = v; d.height = Math.round(v / ratio); }
      else { d.height = v; d.width = Math.round(v * ratio); }
    } else {
      d[key] = v;
    }
    applyFloating(id);
    // 同步另一个输入框和联动的宽/高
    floatingBox.querySelectorAll('input[data-key]').forEach(function (inp) {
      if (inp === source || inp.type === 'checkbox') return;
      var k = inp.getAttribute('data-key');
      var val = k === 'opacity' ? Math.round((d.opacity == null ? 1 : d.opacity) * 100) : Math.round(d[k] || 0);
      if (k in d || k === 'opacity') inp.value = val;
    });
  }
  floatingBox.addEventListener('input', function (e) {
    var t = e.target, key = t.getAttribute && t.getAttribute('data-key');
    if (!key || t.type === 'checkbox') return;
    setFloating(floatingBox.getAttribute('data-id'), key, t.value, t);
  });
  floatingBox.addEventListener('change', function (e) {
    var t = e.target, key = t.getAttribute && t.getAttribute('data-key');
    if (!key) return;
    setFloating(floatingBox.getAttribute('data-id'), key, t.type === 'checkbox' ? t.checked : t.value, t);
  });
  floatingBox.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-action]');
    if (!b) return;
    var id = floatingBox.getAttribute('data-id');
    if (b.getAttribute('data-action') === 'front' && typeof handleBringFrontBtnClick === 'function') handleBringFrontBtnClick(id);
    if (b.getAttribute('data-action') === 'back' && typeof handleSendBackBtnClick === 'function') handleSendBackBtnClick(id);
  });

  // ---------- 选中联动 ----------
  document.addEventListener('qt:select', function (e) {
    var d = e.detail || {};
    if (d.kind === 'global') {
      if (typeof hideAllSectionToolbars === 'function') hideAllSectionToolbars();
      if (typeof showGlobalImageSettings === 'function') showGlobalImageSettings(d.id);
      regroupImagePanel();
      show('image', '图片属性');
    } else if (d.kind === 'text') {
      if (typeof showSectionToolbar === 'function') {
        showSectionToolbar(d.sectionId);
        adoptSectionPanel();
      }
      show('text', '文字与区域样式');
    } else if (d.kind === 'floating') {
      if (typeof hideAllSectionToolbars === 'function') hideAllSectionToolbars();
      renderFloating(d.id);
      show('floating', '浮动图片');
    }
  });
  document.addEventListener('qt:clear', hide);

  // 撤销/重做后，按恢复后的数据刷新面板里的数值
  var lastSel = null;
  document.addEventListener('qt:select', function (e) { lastSel = e.detail || null; }, true);
  document.addEventListener('h5:restored', function () {
    var sel = typeof window.getQuickSelection === 'function' ? window.getQuickSelection() : lastSel;
    if (!sel || !mode) return;
    if (mode === 'floating' && sel.kind === 'floating') renderFloating(sel.id);
    else if (mode === 'image' && sel.kind === 'global' && typeof showGlobalImageSettings === 'function') {
      showGlobalImageSettings(sel.id);
      regroupImagePanel();
      show('image', '图片属性');
    } else if (mode === 'text' && sel.kind === 'text' && typeof showSectionToolbar === 'function') {
      showSectionToolbar(sel.sectionId);
      adoptSectionPanel();
      show('text', '文字与区域样式');
    }
  });

  // 图片设置面板被重新生成（例如勾选某项后原代码会重画）时，重新分组
  var imageContent = document.getElementById('imageSettingsContent');
  if (imageContent) {
    new MutationObserver(function () { if (mode === 'image') regroupImagePanel(); })
      .observe(imageContent, { childList: true });
  }

  // 别的地方关掉了面板内容（图片设置的 ×、区域面板的 ×），就一起取消选中
  if (imageSection) {
    new MutationObserver(function () {
      if (mode === 'image' && imageSection.style.display === 'none') window.closeInspector();
    }).observe(imageSection, { attributes: true, attributeFilter: ['style'] });
  }
  // 原有流程（如“区域布局模式”里的“编辑”按钮）打开的区域面板，也放进右侧栏显示
  new MutationObserver(function () {
    if (adoptSectionPanel() && mode !== 'text') show('text', '文字与区域样式');
  }).observe(document.body, { childList: true });
  new MutationObserver(function () {
    if (mode === 'text' && !body.querySelector('.integrated-toolbar')) window.closeInspector();
  }).observe(body, { childList: true });
})();

// 兜底：如果浏览器仍把这些容器滚动了，立即复位，避免界面整体错位
(function lockLayoutScroll() {
  var sel = ['.preview-panel', '.preview-container', '.main-container'];
  function reset(el) { if (el && (el.scrollTop || el.scrollLeft)) { el.scrollTop = 0; el.scrollLeft = 0; } }
  document.addEventListener('scroll', function (e) {
    var t = e.target;
    if (t === document || t === document.body || t === document.documentElement) { reset(document.body); reset(document.documentElement); return; }
    if (t && t.matches && sel.some(function (s) { return t.matches(s); })) reset(t);
  }, true);
  window.addEventListener('load', function () {
    sel.forEach(function (s) { reset(document.querySelector(s)); });
    reset(document.body);
  });
})();

// ===== 新手引导（第一次打开时显示，3 步）=====
// 1. 点文字直接修改  2. 点图片换图 / AI 生成  3. 改完导出（顺带说明撤销和自动保存）
// 看过一次后不再自动出现；预览区顶部“新手引导”可随时再看。
(function setupOnboarding() {
  var SEEN_KEY = 'h5tool.onboardingSeen.v1';
  var steps = [
    {
      target: function () { return document.querySelector('#canvas .hero-title') || document.querySelector('#canvas .content-title, #canvas .text'); },
      title: '① 点文字，直接修改',
      text: '画布里的任何文字都可以直接点进去改。右侧会出现这块区域的字体、字号、颜色等常用设置。'
    },
    {
      target: function () {
        var img = document.querySelector('#canvas .global-image-container, #canvas .floating-image');
        return img || document.getElementById('canvas');
      },
      title: '② 点图片，换图或 AI 生成',
      text: '选中图片后上方会出现工具条：「换图」用本地图片替换，「AI 生成」用 ComfyUI 生成新素材。右侧可以调宽度、对齐和图层。'
    },
    {
      target: function () { return document.querySelector('.export-section') || document.querySelector('.export-main-btn'); },
      title: '③ 改完，导出长图',
      text: '选择格式后点「导出图片」。改错了随时按 ⌘Z / Ctrl+Z 撤销；所有修改会自动保存，刷新也不会丢。'
    }
  ];

  var overlay, spot, card, index = 0, active = false;

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'guide-overlay';
    spot = document.createElement('div');
    spot.className = 'guide-spot';
    card = document.createElement('div');
    card.className = 'guide-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-live', 'polite');
    overlay.appendChild(spot);
    overlay.appendChild(card);
    // 引导期间拦住所有点击，避免误操作画布
    ['mousedown', 'click', 'dblclick'].forEach(function (t) {
      overlay.addEventListener(t, function (e) {
        if (!card.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
      });
    });
    document.body.appendChild(overlay);
  }

  // 只高亮目标在可视区域里的那一部分（很高的图片也不会把高亮框撑出屏幕）
  function visibleRect(el) {
    var r = el.getBoundingClientRect();
    var top = Math.max(r.top, 0), left = Math.max(r.left, 0);
    var bottom = Math.min(r.bottom, window.innerHeight), right = Math.min(r.right, window.innerWidth);
    var wrap = el.closest && el.closest('.canvas-wrapper');
    if (wrap) {
      var w = wrap.getBoundingClientRect();
      top = Math.max(top, w.top); bottom = Math.min(bottom, w.bottom);
      left = Math.max(left, w.left); right = Math.min(right, w.right);
    }
    if (bottom - top < 40) bottom = top + 40;
    return { top: top, left: left, width: Math.max(40, right - left), height: bottom - top, right: right, bottom: bottom };
  }

  function render() {
    var step = steps[index];
    var el = step.target();
    if (!el) { next(); return; }
    var r = visibleRect(el);
    var pad = 8;
    spot.style.top = (r.top - pad) + 'px';
    spot.style.left = (r.left - pad) + 'px';
    spot.style.width = (r.width + pad * 2) + 'px';
    spot.style.height = (r.height + pad * 2) + 'px';

    card.innerHTML = '';
    var h = document.createElement('div'); h.className = 'guide-title'; h.textContent = step.title;
    var p = document.createElement('div'); p.className = 'guide-text'; p.textContent = step.text;
    var foot = document.createElement('div'); foot.className = 'guide-foot';
    var dots = document.createElement('span'); dots.className = 'guide-dots';
    steps.forEach(function (_, i) { var d = document.createElement('i'); if (i === index) d.className = 'on'; dots.appendChild(d); });
    var skip = document.createElement('button'); skip.type = 'button'; skip.className = 'guide-skip'; skip.textContent = '跳过';
    skip.onclick = finish;
    var go = document.createElement('button'); go.type = 'button'; go.className = 'guide-next';
    go.textContent = index === steps.length - 1 ? '开始使用' : '下一步';
    go.onclick = next;
    foot.appendChild(dots);
    if (index < steps.length - 1) foot.appendChild(skip);
    foot.appendChild(go);
    card.appendChild(h); card.appendChild(p); card.appendChild(foot);

    // 卡片放在高亮区域右边，放不下就放左边，再不行放下方/上方
    var cw = 300, ch = card.offsetHeight || 150, gap = 16;
    var vw = window.innerWidth, vh = window.innerHeight;
    var x, y;
    if (r.right + gap + cw < vw - 8) { x = r.right + gap; y = r.top; }
    else if (r.left - gap - cw > 8) { x = r.left - gap - cw; y = r.top; }
    else { x = r.left + r.width / 2 - cw / 2; y = (r.bottom + gap + ch < vh - 8) ? r.bottom + gap : r.top - gap - ch; }
    x = Math.max(8, Math.min(x, vw - cw - 8));
    y = Math.max(8, Math.min(y, vh - ch - 8));
    card.style.left = Math.round(x) + 'px';
    card.style.top = Math.round(y) + 'px';
    go.focus();
  }

  function next() {
    if (index < steps.length - 1) { index++; render(); } else finish();
  }
  function finish() {
    active = false;
    if (overlay) overlay.classList.remove('show');
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
  }

  window.startOnboarding = function () {
    if (!overlay) build();
    if (typeof window.finishQuickSelection === 'function') window.finishQuickSelection();
    if (typeof hideLayerPanel === 'function') hideLayerPanel();
    if (typeof closeComfyPanel === 'function') closeComfyPanel();
    // 回到画布顶部、用“适应宽度”，保证要讲的东西都看得见
    if (typeof window.setPreviewMode === 'function') {
      var w = document.querySelector('.canvas-wrapper');
      if (w && w.classList.contains('preview-overview')) window.setPreviewMode('fit');
    }
    var c = document.getElementById('canvas');
    if (c) c.scrollTop = 0;
    var wrap = document.querySelector('.canvas-wrapper');
    if (wrap) wrap.scrollTop = 0;
    var cp = document.querySelector('.control-panel');
    if (cp) cp.scrollTop = 0;
    index = 0;
    active = true;
    overlay.classList.add('show');
    setTimeout(render, 80);
  };

  document.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
  }, true);
  window.addEventListener('resize', function () { if (active) render(); });

  // 第一次打开：等原有初始化和“恢复上次编辑”跑完再出现
  var seen = false;
  try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
  if (!seen) window.addEventListener('load', function () { setTimeout(window.startOnboarding, 3500); });
})();
