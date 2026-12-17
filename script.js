(() => {
  "use strict";

  const EMAIL_ADDRESS = "anshumanmaurya1722@gmail.com";

  const header = document.getElementById("site-header");
  const scrollProgress = document.getElementById("scroll-progress");
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));

  const modal = document.getElementById("project-modal");
  const modalContent = document.getElementById("modal-content");
  const modalClose = document.getElementById("modal-close");

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  const toast = document.getElementById("toast");

  let lightboxItems = [];
  let lightboxIndex = 0;
  let toastTimer = null;
  let activeBlobUrls = [];
  let lastFocusedTrigger = null;

  /* ---------- Utilities ---------- */
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      showToast(successMsg);
    } catch {
      showToast("Copy unavailable — please copy manually.");
    }
  }

  function syncBodyLock() {
    const anyOpen = (modal && !modal.hidden) || (lightbox && !lightbox.hidden);
    document.body.style.overflow = anyOpen ? "hidden" : "";
  }

  /* ---------- Scroll Progress & Sticky Header ---------- */
  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const ratio = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

    if (scrollProgress) {
      scrollProgress.style.width = `${ratio}%`;
    }
    if (header) {
      header.classList.toggle("scrolled", scrollTop > 20);
    }
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  /* ---------- Mobile Navigation ---------- */
  function closeMobileNav() {
    if (!navToggle || !mainNav) return;
    mainNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const nextState = !mainNav.classList.contains("is-open");
      mainNav.classList.toggle("is-open", nextState);
      navToggle.setAttribute("aria-expanded", String(nextState));
    });

    mainNav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        closeMobileNav();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        mainNav.classList.contains("is-open") &&
        !mainNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        closeMobileNav();
      }
    });
  }

  /* ---------- Active Nav Link on Scroll ---------- */
  const trackedSections = Array.from(document.querySelectorAll("main section[id]"));
  if ("IntersectionObserver" in window && trackedSections.length > 0) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 }
    );
    trackedSections.forEach((section) => navObserver.observe(section));
  }

  /* ---------- Scroll Reveal Animations ---------- */
  const revealNodes = Array.from(document.querySelectorAll(".reveal"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealNodes.forEach((node) => node.classList.add("is-visible"));
  } else {
    document.documentElement.classList.add("js-reveal");

    const revealInViewport = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      revealNodes.forEach((node) => {
        if (node.classList.contains("is-visible")) return;
        const rect = node.getBoundingClientRect();
        if (rect.top < vh * 0.96 && rect.bottom > 0) {
          node.classList.add("is-visible");
        }
      });
    };

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px 40px 0px" }
    );
    revealNodes.forEach((node) => revealObserver.observe(node));
    revealInViewport();
  }

  /* ---------- Filter Pills (Experience & Projects) ---------- */
  function wireFilterGroup(buttonSelector, itemSelector, dataAttr, categoryKey) {
    const buttons = Array.from(document.querySelectorAll(buttonSelector));
    const items = Array.from(document.querySelectorAll(itemSelector));
    if (buttons.length === 0 || items.length === 0) return;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset[dataAttr] || "all";
        buttons.forEach((b) => b.classList.toggle("active", b === btn));

        items.forEach((item) => {
          const categories = (item.dataset[categoryKey] || "").split(/\s+/);
          const visible = filter === "all" || categories.includes(filter);
          item.hidden = !visible;
          if (visible) {
            item.classList.add("is-visible");
          }
        });
      });
    });
  }

  wireFilterGroup("[data-exp-filter]", "#experience-timeline .timeline-item", "expFilter", "expCategory");
  wireFilterGroup("[data-proj-filter]", "#projects-grid .project-card", "projFilter", "category");

  /* ---------- OpenCV Video Wiring & Local Fallback ---------- */
  function wireModalVideoBehavior(container) {
    const opencvVideo = container.querySelector("#opencv-demo-video");
    const opencvFallback = container.querySelector("#opencv-video-fallback");
    const opencvStatus = container.querySelector("#opencv-video-status");
    const localVideoInput = container.querySelector("#opencv-local-video-input");

    if (!opencvVideo || !opencvFallback) return;

    const sourceEl = opencvVideo.querySelector("source");
    const showFallback = () => {
      opencvVideo.hidden = true;
      opencvFallback.hidden = false;
      if (opencvStatus) {
        opencvStatus.textContent = "Awaiting assets/opencv-pcb-detection.mp4 (or preview local file)";
      }
    };

    const showPlayer = (labelText) => {
      opencvVideo.hidden = false;
      opencvFallback.hidden = true;
      if (opencvStatus && labelText) {
        opencvStatus.textContent = labelText;
      }
    };

    if (sourceEl) {
      sourceEl.addEventListener("error", showFallback);
    }
    opencvVideo.addEventListener("error", showFallback);
    opencvVideo.addEventListener("loadedmetadata", () => {
      showPlayer(opencvStatus ? opencvStatus.textContent : "");
    });

    if (localVideoInput) {
      localVideoInput.addEventListener("change", (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        const objectUrl = URL.createObjectURL(file);
        activeBlobUrls.push(objectUrl);

        opencvVideo.pause();
        opencvVideo.removeAttribute("src");
        opencvVideo.innerHTML = "";
        opencvVideo.src = objectUrl;
        showPlayer(`Local Preview: ${file.name}`);
        opencvVideo.load();
        opencvVideo.play().catch(() => {});
        showToast(`Loaded "${file.name}" for OpenCV video preview`);
      });
    }

    window.setTimeout(() => {
      if (
        opencvVideo.isConnected &&
        opencvVideo.readyState === 0 &&
        opencvVideo.networkState === HTMLMediaElement.NETWORK_NO_SOURCE &&
        !opencvVideo.src.startsWith("blob:")
      ) {
        showFallback();
      }
    }, 600);
  }

  /* ---------- Project Modal ---------- */
  function releaseModalMedia() {
    if (!modalContent) return;
    modalContent.querySelectorAll("video").forEach((video) => {
      video.pause();
      video.removeAttribute("src");
      video.load();
    });
    activeBlobUrls.forEach((url) => URL.revokeObjectURL(url));
    activeBlobUrls = [];
  }

  function openProject(projectId, scrollToVideo = false, triggerEl = null) {
    const template = document.getElementById(`tpl-${projectId}`);
    if (!template || !modal || !modalContent) return;

    releaseModalMedia();
    lastFocusedTrigger = triggerEl || document.activeElement;

    const fragment = template.content.cloneNode(true);
    wireModalVideoBehavior(fragment);

    modalContent.innerHTML = "";
    modalContent.appendChild(fragment);
    modal.hidden = false;
    syncBodyLock();

    const scrollBox = modal.querySelector(".modal-scroll");
    if (scrollBox) {
      scrollBox.scrollTop = 0;
    }

    if (scrollToVideo) {
      const anchor = modalContent.querySelector("#modal-video-anchor");
      if (anchor) {
        window.requestAnimationFrame(() => {
          anchor.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
          const videoEl = anchor.querySelector("video");
          if (videoEl && !videoEl.hidden) {
            videoEl.play().catch(() => {});
          }
        });
      }
    }
    if (modalClose) {
      modalClose.focus();
    }
  }

  function closeProject() {
    if (!modal || modal.hidden) return;
    releaseModalMedia();
    modal.hidden = true;
    modalContent.innerHTML = "";
    syncBodyLock();
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === "function") {
      lastFocusedTrigger.focus();
    }
  }

  document.addEventListener("click", (event) => {
    const videoBtn = event.target.closest(".js-open-video");
    if (videoBtn) {
      event.stopPropagation();
      openProject(videoBtn.dataset.project, true, videoBtn);
      return;
    }

    const openBtn = event.target.closest(".js-open-project");
    if (openBtn) {
      event.stopPropagation();
      openProject(openBtn.dataset.project, false, openBtn);
      return;
    }

    const card = event.target.closest(".project-card[data-project]");
    if (card && !event.target.closest("a, button")) {
      openProject(card.dataset.project, false, card);
    }
  });

  if (modalClose) {
    modalClose.addEventListener("click", closeProject);
  }
  if (modal) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeProject();
      }
    });
  }

  /* ---------- Gallery Switching & Unified Lightbox ---------- */
  function renderLightboxImage() {
    if (!lightboxImg || !lightboxCaption || lightboxItems.length === 0) return;
    const current = lightboxItems[lightboxIndex];
    lightboxImg.src = current.src;
    lightboxImg.alt = current.alt;
    lightboxCaption.textContent = current.caption;

    const multi = lightboxItems.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !multi;
    if (lightboxNext) lightboxNext.hidden = !multi;
  }

  function openLightbox(items, startIndex = 0) {
    if (!lightbox || !items.length) return;
    lightboxItems = items;
    lightboxIndex = Math.max(0, Math.min(items.length - 1, startIndex));
    renderLightboxImage();
    lightbox.hidden = false;
    syncBodyLock();
    if (lightboxClose) {
      lightboxClose.focus();
    }
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxItems = [];
    syncBodyLock();
  }

  function stepLightbox(delta) {
    if (!lightboxItems.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
    renderLightboxImage();
  }

  if (modalContent) {
    modalContent.addEventListener("click", (event) => {
      const thumb = event.target.closest(".thumb-btn");
      if (thumb) {
        const gallerySection = thumb.closest(".modal-gallery-section");
        if (!gallerySection) return;
        const mainImg = gallerySection.querySelector(".gallery-main");
        gallerySection.querySelectorAll(".thumb-btn").forEach((btn) => {
          btn.classList.toggle("active", btn === thumb);
        });
        if (mainImg && thumb.dataset.src) {
          mainImg.src = thumb.dataset.src;
          mainImg.dataset.caption = thumb.dataset.caption || "";
          const thumbPreview = thumb.querySelector("img");
          if (thumbPreview) mainImg.alt = thumbPreview.alt;
        }
        return;
      }

      const zoomable = event.target.closest(".js-zoomable");
      if (zoomable) {
        const gallerySection = zoomable.closest(".modal-gallery-section");
        const thumbs = gallerySection ? Array.from(gallerySection.querySelectorAll(".thumb-btn")) : [];
        if (thumbs.length > 0) {
          const items = thumbs.map((btn) => {
            const img = btn.querySelector("img");
            return {
              src: btn.dataset.src || (img ? img.src : ""),
              alt: img ? img.alt : "Project view",
              caption: btn.dataset.caption || ""
            };
          });
          const activeIdx = Math.max(0, thumbs.findIndex((btn) => btn.classList.contains("active")));
          openLightbox(items, activeIdx);
        } else {
          openLightbox(
            [
              {
                src: zoomable.src,
                alt: zoomable.alt || "Project image",
                caption: zoomable.dataset.caption || ""
              }
            ],
            0
          );
        }
      }
    });
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => stepLightbox(1));
  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });
  }

  /* ---------- Keyboard Controls (Esc / Arrow Navigation) ---------- */
  document.addEventListener("keydown", (event) => {
    if (lightbox && !lightbox.hidden) {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowLeft") stepLightbox(-1);
      else if (event.key === "ArrowRight") stepLightbox(1);
      return;
    }

    if (modal && !modal.hidden && event.key === "Escape") {
      closeProject();
      return;
    }

    if (mainNav && mainNav.classList.contains("is-open") && event.key === "Escape") {
      closeMobileNav();
    }
  });

  /* ---------- Contact Actions & Mailto Composer ---------- */
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyPortfolioBtn = document.getElementById("copy-portfolio-btn");
  const contactForm = document.getElementById("contact-form");
  const copyDraftBtn = document.getElementById("copy-draft-btn");

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", () => {
      copyText(EMAIL_ADDRESS, `Copied ${EMAIL_ADDRESS}`);
    });
  }

  if (copyPortfolioBtn) {
    copyPortfolioBtn.addEventListener("click", () => {
      copyText(window.location.href, "Copied portfolio URL to clipboard");
    });
  }

  function buildMessagePayload() {
    const nameInput = document.getElementById("msg-name");
    const subjectInput = document.getElementById("msg-subject");
    const bodyInput = document.getElementById("msg-body");

    const name = nameInput ? nameInput.value.trim() : "";
    const subject = subjectInput ? subjectInput.value.trim() : "";
    const body = bodyInput ? bodyInput.value.trim() : "";

    return {
      subject: subject || "Embedded Systems / IoT Inquiry",
      body: name ? `Hi Anshuman,\n\n${body}\n\n— ${name}` : body
    };
  }

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const payload = buildMessagePayload();
      const mailtoUrl = `mailto:${EMAIL_ADDRESS}?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(payload.body)}`;
      window.location.href = mailtoUrl;
      showToast("Opening default email client...");
    });
  }

  if (copyDraftBtn) {
    copyDraftBtn.addEventListener("click", () => {
      const payload = buildMessagePayload();
      const formatted = `To: ${EMAIL_ADDRESS}\nSubject: ${payload.subject}\n\n${payload.body}`;
      copyText(formatted, "Copied email message draft to clipboard");
    });
  }
})();
