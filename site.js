"use strict";

const one = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const useIcon = (button, name) => one("use", button).setAttribute("href", "#i-" + name);
const langButton = one("#language");
const menu = one("#menu");
const nav = one("nav");
const links = all("a", nav);
const sections = links.map(link => one(link.hash));
const header = one("header");
let english = false;

// Defer offscreen images until just before they come into view.
// Without JavaScript or an observer, the native lazy loading hints still apply.
if ("IntersectionObserver" in window) {
  const near = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const box = entry.target;
      for (const picture of all("picture", box)) picture.hidden = false;
      near.unobserve(box);
    }
  }, {rootMargin:"420px 0px"});
  for (const box of all(".zoom, .trail-photo, .seal")) {
    if (box.getBoundingClientRect().top > innerHeight + 420) {
      for (const picture of all("picture", box)) picture.hidden = true;
      near.observe(box);
    }
  }
}

function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  useIcon(menu, open ? "X" : "Menu");
}
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener("focusout", event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});

function highlightSection() {
  const marker = header.offsetHeight + innerHeight * .18;
  let index = sections.findLastIndex(section => section.getBoundingClientRect().top <= marker);
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) {
    const anchored = links.findIndex(link => link.hash === location.hash);
    const targetVisible = anchored >= 0 && sections[anchored].getBoundingClientRect().top >= header.offsetHeight - 2;
    index = targetVisible ? anchored : sections.length - 1;
  }
  links.forEach((link, i) => {
    if (i === Math.max(0, index)) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
let pending = false;
function onScroll() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { highlightSection(); pending = false; });
}
addEventListener("scroll", onScroll, {passive:true});
addEventListener("hashchange", onScroll);
addEventListener("resize", () => {
  if (innerWidth > 880) setMenu(false);
  onScroll();
});
addEventListener("load", onScroll);

const copyButton = one(".copy");
const feedback = one(".feedback");
let copyTimer;
function resetFeedback() {
  clearTimeout(copyTimer);
  feedback.textContent = "";
  copyButton.classList.remove("copied");
  useIcon(copyButton, "Copy");
}
copyButton.addEventListener("click", async () => {
  resetFeedback();
  const address = one(".mail span");
  try {
    await navigator.clipboard.writeText(address.textContent);
    copyButton.classList.add("copied");
    useIcon(copyButton, "Check");
    feedback.textContent = english ? "Email copied" : "邮箱已复制";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(address);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = english ? "Select Copy to copy the address" : "已选中邮箱，请手动复制";
  }
  copyTimer = setTimeout(resetFeedback, 2600);
});

// Preserve the original Chinese content for instant language changes.
const translations = [
  ["en", "textContent"], ["aria", "ariaLabel"], ["alt", "alt"]
].flatMap(([key, property]) => all("[data-" + key + "]").map(node => ({
  node, property, zh:node[property], en:node.dataset[key]
})));
const title = document.title;
const description = one('meta[name="description"]');
const chineseDescription = description.content;
function setLanguage(isEnglish) {
  resetFeedback();
  english = isEnglish;
  document.documentElement.lang = english ? "en" : "zh-CN";
  document.title = english ? "Xin Shao | Personal Homepage" : title;
  description.content = english ? "Xin Shao, a master’s student at Wuhan University. I study wake words, multi-speaker speech recognition, weak LiDAR signal detection, and terrain and sea surface reconstruction." : chineseDescription;
  translations.forEach(({node,property,zh,en}) => node[property] = english ? en : zh);
  onScroll();
}
langButton.addEventListener("click", () => {
  const section = one('nav [aria-current]')?.hash;
  const top = section && one(section).getBoundingClientRect().top;
  setLanguage(!english);
  if (section && section !== "#about") scrollBy({top:one(section).getBoundingClientRect().top-top, behavior:"instant"});
  try { localStorage.setItem("xs-locale", english ? "en" : "zh"); } catch {}
});
try { if (localStorage.getItem("xs-locale") === "en") setLanguage(true); } catch {}

const internships = {
  nio: {
    models: ["qbyt", "qbyat"],
    zh: [
      ["自定义唤醒", "基于 CKWS（5M）引入 QbyT（0.57M），在 2,800 词测试集中召回较 CKWS（5M）+ FA（1.56M）相对提升 3.37%；误唤醒测试中，每万条误报由 11.49 次降至 3.91 次，同源 Top 106 训练词召回达到基线的 96.42%。此外，引入 QbyAT（0.64M），融合注册文本与参考语音，在 1,500 词测试集中召回较基线相对提升 5.26%，错词误接受优于基线。"],
      ["数据 Pipeline", "搭建 Kimi（10B）ASR 内容核验、MFA 对齐切片与质量复核流水线，筛选 52.28 万条合格线上语音（约 500 小时）用于 QbyT 训练；另筛选 5.76 万条可配对语音记录用于 QbyAT。"],
      ["快速语音优化", "基于线上同人音频，使用 Qwen3-TTS 和 VoxCPM2 克隆合成快语速“嗨糯米”近音样本；微调 CKWS + FA，实车近音误唤醒由 20 次降至 7 次，正例唤醒数保留基线的 95%。"]
    ],
    en: [
      ["Custom wake words", "I added QbyT (0.57M parameters) to CKWS (5M). On a 2,800-word test set, recall improved by 3.37% relative to CKWS (5M) + FA (1.56M). False activations fell from 11.49 to 3.91 per 10,000 examples. On the top 106 training words from the same source, recall reached 96.42% of the baseline. I also introduced QbyAT (0.64M), which combines the registered text and a reference recording. On a 1,500-word test set, recall improved by 5.26% over the baseline, with fewer false accepts for incorrect phrases."],
      ["Data pipeline", "I built a pipeline for transcript verification with Kimi (10B), forced alignment and segmentation with MFA, and quality checks. I selected 522,800 speech samples from production (about 500 hours) for QbyT training and 57,600 records suitable for pairing for QbyAT."],
      ["Fast speech", "Using recordings of the same speakers from production, I synthesized fast-spoken near matches to “Hi Nuomi” with Qwen3-TTS and VoxCPM2. Fine-tuning CKWS + FA reduced false activations on those near matches from 20 to 7 in vehicle tests, while retaining 95% of the baseline’s correct activations."]
    ]
  },
  fly: {
    models: ["beats", "cnn-tcn"],
    zh: [
      ["声音检测与分类", "面向静音、人声检测与 8 类声音事件识别，完成 BEATs 微调及 Whisper Base 对照评测，宏平均 F₁ 达 93.4%，比 Whisper Base（89.7%）高 3.7 个百分点。将内部模型迁至独立训练框架，实现多 LMDB 分块加载与双路数据异步读取。通过声音事件同源评测与人声跨源评测，分析噪声和数据来源对识别效果的影响。"],
      ["流式人声检测", "开发多尺度因果 CNN–TCN（0.7M）帧级识别网络并封装为流式 SDK，支持音频分块输入与帧级检测输出。结合难负样本回采与语音起止点联合监督，减少背景声误报与语音边界截断。在同域留出集上，人声帧级 F₁ 达 0.971。"]
    ],
    en: [
      ["Sound detection and classification", "I fine-tuned BEATs to detect silence and speech and recognize eight sound event classes. It reached 93.4% macro F1, 3.7 percentage points above Whisper Base (89.7%). I moved an internal model to a standalone training framework with chunked loading from multiple LMDB databases and two asynchronous read paths. I examined the effects of noise and data sources through within-source evaluation for sound events and cross-source evaluation for speech."],
      ["Streaming voice activity detection", "I developed a 0.7M-parameter multiscale causal CNN–TCN and packaged it as a streaming SDK that accepts audio chunks and returns frame-level decisions. Hard-negative mining and joint supervision of speech onset and offset reduced false positives from background sounds and truncation at speech boundaries. Frame-level speech F1 reached 0.971 on an in-domain holdout set."]
    ]
  },
  byte: {
    models: [],
    zh: [
      ["商家服务会话打标", "基于 Mimo 搭建“问题标签”和“问题洞察”工作流，输入 ASR 转写、OCR 文本、会话及隐式文本。针对意图识别偏差和上下文干扰，优化标签判定，三级标签准确率分别达 81% 和 85%，覆盖千川、AD、抖+、星图、本地推 5 个业务。"],
      ["客服与广告审核 Agent", "搭建客服自动归因与回归评测流程，结构化客服 SOP，独立解决率提升 8.3%；参与 19 个高准确率多模态广告审核 Agent 的参数映射和插件替换，封装为可复用 Skill。"]
    ],
    en: [
      ["Merchant support conversation tagging", "I built two Mimo workflows for issue tagging and issue analysis using ASR transcripts, OCR text, conversations and implicit text. I refined label assignment to address misclassified intents and interference from context. Third-level label accuracy reached 81% and 85%, respectively, across five products — Qianchuan, AD, Dou+, Xingtu and Local Ads."],
      ["Customer support and ad review agents", "I automated root-cause analysis and regression evaluation for customer support and structured the support procedures. The independent resolution rate rose by 8.3%. I also helped map parameters and replace plugins for 19 high-accuracy multimodal ad review agents, packaging the workflows as reusable skills."]
    ]
  }
};

const details = one("#details");
const detailBody = one(".detail-body");
const detailTitle = one("#detail-title");
function addText(tag, text) {
  const child = document.createElement(tag);
  child.textContent = text;
  detailBody.append(child);
  return child;
}
all(".detail-link").forEach(button => button.addEventListener("click", () => {
  const card = button.closest("article");
  detailTitle.textContent = one("h3 span", card).textContent;
  detailBody.replaceChildren();
  const meta = all(".metadata span", card).map(el => el.textContent);
  const role = addText("p", one(".company p", card).textContent);
  role.className = "role";
  const period = document.createElement("span");
  period.textContent = meta.join(" · ");
  role.append(" · ", period);
  const job = internships[button.dataset.detail];
  if (job.models.length) {
    const jump = addText("div", "");
    jump.className = "model-links";
    for (const model of job.models) {
      const tab = one('[data-model="' + model + '"]');
      const link = document.createElement("button");
      link.type = "button";
      link.setAttribute("aria-haspopup", "dialog");
      link.textContent = tab.textContent + (english ? " diagram" : " 架构图");
      link.append(one("#architectures .expand .icon").cloneNode(true));
      link.addEventListener("click", () => {
        tab.click();
        showImage(one("#architectures .zoom"));
      });
      jump.append(link);
    }
  }
  job[english ? "en" : "zh"].forEach(([heading,text]) => {
    addText("h3", heading);
    addText("p", text);
  });
  details.showModal();
  details.scrollTop = 0;
}));
one(".credits").addEventListener("click", () => {
  detailTitle.textContent = one(".credits").textContent;
  const content = one("#art-credit").content;
  detailBody.replaceChildren(one(english ? ".en" : ".zh", content).cloneNode(true));
  details.showModal();
});
all("dialog").forEach(dialog => {
  one(".close", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
});

all(".figure-switch").forEach(group => {
  const switches = all("button", group);
  const figure = group.closest("figure");
  const pictures = all(".zoom img", figure);
  const descriptions = all(".network-caption span", figure);
  switches.forEach((button, selected) => button.addEventListener("click", () => {
    pictures.forEach((image, index) => {
      image.hidden = index !== selected;
      if (descriptions[index]) descriptions[index].hidden = image.hidden;
      switches[index].setAttribute("aria-pressed", String(index === selected));
    });
  }));
});

const viewer = one("#viewer");
const area = one(".image-area");
const enlarged = one("img", area);
const photos = all(".trail-photo");
const photoControls = one(".photo-controls");
let photoIndex = -1;
let openDiagram = null;
let fullSizeRequest;
function cancelFullSize() {
  if (!fullSizeRequest) return;
  fullSizeRequest.onload = fullSizeRequest.onerror = null;
  fullSizeRequest.removeAttribute("src");
  fullSizeRequest = null;
}
viewer.addEventListener("close", () => {
  openDiagram = null;
  cancelFullSize();
});
const tallDiagram = matchMedia("(max-width: 640px)");
function setDiagramSource(image) {
  const source = tallDiagram.matches ? one("source", image.closest("picture")) : null;
  enlarged.src = source ? source.srcset : image.src;
  setImageSize(source || image);
}
function setImageSize(source) {
  const w = source.getAttribute("width");
  const h = source.getAttribute("height");
  enlarged.dataset.ratio = w / h;
  enlarged.style.aspectRatio = w + " / " + h;
}
tallDiagram.addEventListener("change", () => {
  if (viewer.open && openDiagram) {
    setDiagramSource(openDiagram);
    scaleFigure(0);
  }
});
const zoomLevels = [1,1.5,2,3,4,5,6];
let zoomIndex = 0;
function scaleFigure(index) {
  if (!viewer.open) return;
  const old = enlarged.getBoundingClientRect();
  const box = area.getBoundingClientRect();
  const x = old.width ? (box.left + area.clientWidth / 2 - old.left) / old.width : .5;
  const y = old.height ? (box.top + area.clientHeight / 2 - old.top) / old.height : .5;
  zoomIndex = Math.max(0, Math.min(zoomLevels.length-1, index));
  const ratio = Number(enlarged.dataset.ratio) || 1;
  const fit = Math.min(area.clientWidth - 12, (area.clientHeight - 12) * ratio);
  enlarged.style.width = Math.floor(fit * zoomLevels[zoomIndex]) + "px";
  area.scrollLeft = enlarged.offsetWidth * x - area.clientWidth / 2;
  area.scrollTop = enlarged.offsetHeight * y - area.clientHeight / 2;
  area.classList.toggle("movable", zoomIndex > 0);
  one('[data-zoom="-1"]').disabled = zoomIndex === 0;
  one('[data-zoom="1"]').disabled = zoomIndex === zoomLevels.length-1;
}
function showImage(button) {
  const image = one("img:not([hidden])", button);
  const figure = button.closest("figure");
  const title = one('[aria-pressed="true"]',figure);
  photoIndex = photos.indexOf(button);
  photoControls.hidden = photoIndex < 0;
  viewer.classList.toggle("photos", photoIndex >= 0);
  one(".photo-counter").textContent = photoIndex >= 0 ? (photoIndex + 1) + " / " + photos.length : "";
  const label = one(".network-caption span:not([hidden])", figure);
  if (title?.dataset.model) {
    one("#figure-title").textContent = title.textContent + " · " + label.textContent;
  } else if (title) {
    one("#figure-title").textContent = figure.dataset.label + " · " + (label?.textContent || title.textContent);
  } else {
    one("#figure-title").textContent = one("figcaption",figure).textContent;
  }
  enlarged.alt = image.alt;
  cancelFullSize();
  openDiagram = title?.dataset.model ? image : null;
  if (openDiagram) {
    setDiagramSource(openDiagram);
  } else {
    setImageSize(image);
    enlarged.src = image.currentSrc || image.src;
  }
  // Keep vector diagrams in the layout chosen for the viewport.
  if (!openDiagram && enlarged.src !== image.src) {
    const original = fullSizeRequest = new Image();
    original.decoding = "async";
    original.src = image.src;
    const swap = () => {
      if (fullSizeRequest !== original || !viewer.open) return;
      enlarged.src = original.src;
      fullSizeRequest = null;
    };
    if (original.decode) original.decode().then(swap).catch(() => {});
    else original.onload = swap;
  }
  enlarged.style.width = "100%";
  if (!viewer.open) viewer.showModal();
  scaleFigure(0);
}
all(".zoom, .trail-photo").forEach(button => button.addEventListener("click", () => showImage(button)));
function stepPhoto(step) {
  if (photoIndex < 0) return;
  showImage(photos[(photoIndex + step + photos.length) % photos.length]);
}
all("[data-step]").forEach(button => button.addEventListener("click", () => {
  stepPhoto(Number(button.dataset.step));
}));
let swipeStart;
area.addEventListener("touchstart", event => {
  swipeStart = photoIndex >= 0 && !zoomIndex && event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
area.addEventListener("touchend", event => {
  if (!swipeStart) return;
  const dx = event.changedTouches[0].clientX - swipeStart.clientX;
  const dy = event.changedTouches[0].clientY - swipeStart.clientY;
  swipeStart = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) stepPhoto(dx < 0 ? 1 : -1);
}, {passive:true});
area.addEventListener("touchcancel", () => { swipeStart = null; });
all("[data-zoom]").forEach(button => button.addEventListener("click", () => {
  const step = Number(button.dataset.zoom);
  scaleFigure(step === 0 ? 0 : zoomIndex + step);
}));
addEventListener("resize", () => { if (viewer.open) scaleFigure(0); });
viewer.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey) return;
  if (photoIndex >= 0 && !zoomIndex && ["ArrowLeft","ArrowRight"].includes(event.key)) {
    event.preventDefault();
    stepPhoto(event.key === "ArrowLeft" ? -1 : 1);
  }
  if (event.key === "+" || event.key === "=") scaleFigure(zoomIndex+1);
  if (event.key === "-") scaleFigure(zoomIndex-1);
  if (event.key === "0") scaleFigure(0);
});
let drag;
area.addEventListener("pointerdown", event => {
  if (event.pointerType !== "mouse" || !zoomIndex || event.button !== 0) return;
  drag = {x:event.clientX, y:event.clientY, left:area.scrollLeft, top:area.scrollTop};
  area.setPointerCapture(event.pointerId);
  area.classList.add("dragging");
});
area.addEventListener("pointermove", event => {
  if (!drag) return;
  area.scrollLeft = drag.left + drag.x - event.clientX;
  area.scrollTop = drag.top + drag.y - event.clientY;
});
area.addEventListener("lostpointercapture", () => {
  drag = null;
  area.classList.remove("dragging");
});

