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
    zh: [
      ["自定义唤醒","在 CKWS 上引入 0.57M 参数的文本匹配模型 QbyT。在 2,800 词测试集上，相比 CKWS + FA，召回率相对提升 3.37%。在误唤醒测试中，每万条样本的误报从 11.49 次降至 3.91 次。"],
      ["文本与语音联合注册","QbyAT 同时利用用户注册的文本与参考语音。在 1,500 词测试集上，召回率较基线相对提升 5.26%，对错误唤醒词的误接受也更少。"],
      ["训练数据与实车验证","通过语音转写核验、强制对齐和质量复核，筛选出约 500 小时的训练语音。针对快语速近音词补充合成样本并微调模型后，实车测试中近音误唤醒从 20 次降至 7 次，正确唤醒次数保留了基线的 95%。"]
    ],
    en: [
      ["Custom wake words","I added QbyT, a 0.57M-parameter text matching model, to CKWS. On a 2,800-word test set, recall improved by 3.37% relative to CKWS + FA. False activations fell from 11.49 to 3.91 per 10,000 test examples."],
      ["Text and voice enrollment","QbyAT combined the registered text and a reference recording. On a 1,500-word test set it improved recall by 5.26% relative to the baseline and reduced false accepts for incorrect phrases."],
      ["Training data and in-car tests","I screened about 500 hours of speech using transcript verification, forced alignment and quality checks. Fine-tuning on synthesized, fast-spoken near matches reduced in-car false activations from 20 to 7 while retaining 95% of the baseline’s correct activations."]
    ]
  },
  byte: {
    zh: [
      ["商家服务会话打标","我用 Mimo 搭建“问题标签”和“问题洞察”两套工作流，结合语音转写、图片文字识别结果和会话上下文，减少意图误判。两套流程的三级标签准确率分别达到 81% 和 85%，覆盖千川、AD、抖+、星图、本地推五个业务。"],
      ["客服问题归因与评测","我将客服操作规范整理为可供模型调用的步骤，搭建自动归因和回归评测流程，使独立解决率提升 8.3%。"],
      ["多模态广告审核","参与 19 个广告审核智能体的参数映射和插件替换，将相同的审核流程封装为可复用的技能。"]
    ],
    en: [
      ["Merchant support conversations","I built two Mimo workflows to classify and analyze issues, using transcripts, text from images and conversation context. Their third-level label accuracies reached 81% and 85%, covering five business lines."],
      ["Support evaluation","I structured support procedures for model use and built automated root-cause analysis and regression evaluations. The independent resolution rate rose by 8.3%."],
      ["Multimodal ad review","I helped migrate parameters and replace plugins for 19 ad review agents, turning common checks into reusable skills."]
    ]
  },
  fly: {
    zh: [
      ["声音检测与分类","面向静音、人声和八类声音事件，我微调 BEATs，并与 Whisper Base 对照评测。宏平均 F₁ 达到 93.4%，比 Whisper Base 的 89.7% 高 3.7 个百分点。"],
      ["流式人声检测","我开发了一个含 0.7M 参数的多尺度因果 CNN–TCN 网络，并封装成接收音频块、逐帧输出检测结果的 SDK。结合难负样本回采和语音起止点联合监督，同域留出集上的人声帧级 F₁ 达到 0.971。"],
      ["训练框架与评测","我将模型迁移至独立训练框架，支持多 LMDB 分块加载与双路异步读取。通过同源和跨源评测，分析了噪声和数据来源对识别效果的影响。"]
    ],
    en: [
      ["Sound detection and classification","I fine-tuned BEATs for silence, speech and eight kinds of sound events. It reached a macro F1 of 93.4%, up 3.7 percentage points from the Whisper Base score of 89.7%."],
      ["Streaming voice activity detection","I developed a 0.7M-parameter multiscale causal CNN–TCN and packaged it as a streaming SDK with audio chunk input and frame-level output. Hard-negative mining and speech boundary supervision helped it reach a frame-level F1 of 0.971 on a held-out in-domain set."],
      ["Training and evaluation","I migrated the model to an independent training framework with chunked LMDB loading and asynchronous reading. I compared performance within and across sources to study how noise and data collection affected recognition."]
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
  addText("p", [one(".company p", card).textContent, ...meta].join(" · ")).className = "role";
  internships[button.dataset.detail][english ? "en" : "zh"].forEach(([heading,text]) => {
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
  const pictures = all(".zoom img", group.closest("figure"));
  switches.forEach((button, selected) => button.addEventListener("click", () => {
    pictures.forEach((image, index) => {
      image.hidden = index !== selected;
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
let fullSizeRequest;
function cancelFullSize() {
  if (!fullSizeRequest) return;
  fullSizeRequest.onload = fullSizeRequest.onerror = null;
  fullSizeRequest.removeAttribute("src");
  fullSizeRequest = null;
}
viewer.addEventListener("close", cancelFullSize);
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
  one("#figure-title").textContent = title ? figure.dataset.label + " · " + title.textContent : one("figcaption",figure).textContent;
  enlarged.alt = image.alt;
  cancelFullSize();
  // Show the cached preview instantly. Replace it only after the original decodes.
  enlarged.src = image.currentSrc || image.src;
  if (enlarged.src !== image.src) {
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
  enlarged.dataset.ratio = image.getAttribute("width") / image.getAttribute("height");
  enlarged.style.aspectRatio = image.getAttribute("width") + " / " + image.getAttribute("height");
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

