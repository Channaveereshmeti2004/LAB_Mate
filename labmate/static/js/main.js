(function () {
  // 1. Dark Mode persistence
  const savedTheme = localStorage.getItem("labmate-theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  function updateThemeButton(theme) {
    const btn = document.getElementById("themeToggleBtn");
    if (!btn) return;
    btn.innerHTML =
      theme === "dark"
        ? '<i class="fa-solid fa-sun me-1"></i>Light'
        : '<i class="fa-solid fa-moon me-1"></i>Dark';
  }

  function escapeText(value) {
    const div = document.createElement("div");
    div.textContent = value == null ? "" : String(value);
    return div.innerHTML;
  }

  document.addEventListener("DOMContentLoaded", function () {
    updateThemeButton(document.documentElement.getAttribute("data-theme"));

    const toggleBtn = document.getElementById("themeToggleBtn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        const current = document.documentElement.getAttribute("data-theme");
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("labmate-theme", next);
        updateThemeButton(next);
      });
    }

    // 2. Copy Source Code
    const copyBtn = document.getElementById("copyCodeBtn");
    const rawCodeEl = document.getElementById("rawSourceCode");
    if (copyBtn && rawCodeEl) {
      copyBtn.addEventListener("click", function () {
        navigator.clipboard.writeText(rawCodeEl.value || rawCodeEl.textContent || "").then(function () {
          const original = copyBtn.innerHTML;
          copyBtn.innerHTML = '<i class="fa-solid fa-check me-1"></i>Copied';
          setTimeout(function () {
            copyBtn.innerHTML = original;
          }, 1800);
        });
      });
    }

    // 3. Interactive Line-by-Line Highlighting
    const expCards = document.querySelectorAll(".lm-exp-card[data-start-line]");
    const codeRows = document.querySelectorAll(".lm-code-line[data-line]");

    function highlightRange(start, end) {
      codeRows.forEach(function (row) {
        const line = parseInt(row.getAttribute("data-line"), 10);
        if (line >= start && line <= end) {
          row.classList.add("is-highlighted");
        } else {
          row.classList.remove("is-highlighted");
        }
      });
    }

    expCards.forEach(function (card) {
      const start = parseInt(card.getAttribute("data-start-line"), 10);
      const end = parseInt(card.getAttribute("data-end-line"), 10);

      card.addEventListener("mouseenter", function () {
        highlightRange(start, end);
      });
      card.addEventListener("click", function () {
        expCards.forEach((c) => c.classList.remove("is-active"));
        card.classList.add("is-active");
        highlightRange(start, end);
        const targetRow = document.querySelector('.lm-code-line[data-line="' + start + '"]');
        if (targetRow) {
          targetRow.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });

    // 4. Faculty Line-Picker Helper
    const pickerLines = document.querySelectorAll("[data-pick-line]");
    const startInput = document.getElementById("startLineInput");
    const endInput = document.getElementById("endLineInput");
    if (pickerLines.length && startInput && endInput) {
      let pickingSecond = false;
      pickerLines.forEach(function (el) {
        el.style.cursor = "pointer";
        el.addEventListener("click", function () {
          const num = parseInt(el.getAttribute("data-pick-line"), 10);
          if (!pickingSecond) {
            startInput.value = num;
            endInput.value = num;
            pickingSecond = true;
          } else {
            const first = parseInt(startInput.value, 10) || num;
            startInput.value = Math.min(first, num);
            endInput.value = Math.max(first, num);
            pickingSecond = false;
          }
        });
      });
    }

    // 5. Faculty Program Editor — Gemini AI Generation & Inline Explanation Review
    const editorForm = document.getElementById("programEditorForm");
    if (editorForm) {
      const listEl = document.getElementById("inlineExplanationsList");
      const hiddenExpInput = document.getElementById("aiExplanationsJsonInput");
      const hiddenVivaInput = document.getElementById("vivaQuestionsJsonInput");
      const submitActionInput = document.getElementById("submitActionInput");
      const feedbackBox = document.getElementById("aiFeedbackBox");
      const feedbackAlert = document.getElementById("aiFeedbackAlert");
      const feedbackText = document.getElementById("aiFeedbackText");
      const retryBtn = document.getElementById("aiRetryBtn");
      const generateBtn = document.getElementById("generateAiBtn");
      const regenerateBtn = document.getElementById("regenerateAiBtn");
      const addRowBtn = document.getElementById("addInlineExplanationBtn");

      function createExplanationRow(startLine, endLine, text) {
        const wrapper = document.createElement("div");
        wrapper.className = "lm-card p-3 inline-exp-row";
        wrapper.innerHTML =
          '<div class="row g-2 align-items-center mb-2">' +
          '  <div class="col-4 col-md-2"><label class="small text-muted">Start Line</label><input type="number" min="1" class="form-control form-control-sm exp-start" value="' +
          escapeText(startLine) +
          '" /></div>' +
          '  <div class="col-4 col-md-2"><label class="small text-muted">End Line</label><input type="number" min="1" class="form-control form-control-sm exp-end" value="' +
          escapeText(endLine) +
          '" /></div>' +
          '  <div class="col-4 col-md-8 text-end"><button type="button" class="btn btn-sm btn-outline-danger remove-exp-row">Remove</button></div>' +
          "</div>" +
          '<textarea rows="2" class="form-control form-control-sm exp-text"></textarea>';
        wrapper.querySelector(".exp-text").value = text || "";
        return wrapper;
      }

      if (listEl) {
        listEl.addEventListener("click", function (ev) {
          if (ev.target.classList.contains("remove-exp-row")) {
            const row = ev.target.closest(".inline-exp-row");
            if (row) row.remove();
          }
        });
      }

      if (addRowBtn && listEl) {
        addRowBtn.addEventListener("click", function () {
          const rows = listEl.querySelectorAll(".inline-exp-row");
          const nextLine = rows.length ? rows.length + 1 : 1;
          listEl.appendChild(createExplanationRow(nextLine, nextLine, ""));
        });
      }

      function serializeInlineExplanations() {
        if (!listEl || !hiddenExpInput) return;
        const rows = listEl.querySelectorAll(".inline-exp-row");
        const items = [];
        rows.forEach(function (row, idx) {
          const s = parseInt(row.querySelector(".exp-start").value, 10) || 1;
          const e = parseInt(row.querySelector(".exp-end").value, 10) || s;
          const txt = (row.querySelector(".exp-text").value || "").trim();
          if (txt) {
            items.push({ start_line: s, end_line: Math.max(s, e), explanation: txt, sequence_number: idx + 1 });
          }
        });
        hiddenExpInput.value = JSON.stringify(items);
      }

      document.querySelectorAll(".program-submit-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (submitActionInput) {
            submitActionInput.value = btn.getAttribute("data-action") || "";
          }
          serializeInlineExplanations();
        });
      });

      editorForm.addEventListener("submit", function () {
        serializeInlineExplanations();
      });

      function showAiFeedback(type, message, showRetry) {
        if (!feedbackBox || !feedbackAlert || !feedbackText) return;
        feedbackBox.classList.remove("d-none");
        feedbackAlert.className =
          "alert alert-" + type + " mb-0 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2";
        feedbackText.textContent = message;
        if (retryBtn) {
          retryBtn.classList.toggle("d-none", !showRetry);
        }
      }

      async function triggerAiGeneration(isRegenerate) {
        const sourceCode = (document.getElementById("progCodeInput")?.value || "").trim();
        const title = (document.getElementById("progTitleInput")?.value || "").trim();
        const lang = (document.getElementById("progLangInput")?.value || "C").trim();
        const existingRows = listEl ? listEl.querySelectorAll(".inline-exp-row").length : 0;

        if (!sourceCode) {
          showAiFeedback("warning", "Please paste source code before generating an AI explanation.", false);
          return;
        }

        if ((isRegenerate || existingRows > 0) && existingRows > 0) {
          const confirmed = window.confirm(
            "Replace existing explanations with a newly generated AI explanation?"
          );
          if (!confirmed) return;
        }

        if (generateBtn) generateBtn.disabled = true;
        if (regenerateBtn) regenerateBtn.disabled = true;
        showAiFeedback("info", "Analyzing source code with Gemini AI...", false);

        try {
          const resp = await fetch(editorForm.getAttribute("data-ai-endpoint"), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": editorForm.getAttribute("data-csrf") || "",
              Accept: "application/json",
            },
            body: JSON.stringify({
              title: title,
              programming_language: lang,
              source_code: sourceCode,
              program_id: editorForm.getAttribute("data-program-id") || null,
              save_to_db: Boolean(editorForm.getAttribute("data-program-id")),
            }),
          });

          const payload = await resp.json().catch(function () {
            return { error: "Unexpected server response." };
          });

          if (!resp.ok || !payload.ok) {
            showAiFeedback(
              "danger",
              payload.error || "AI generation failed. Existing explanations were kept intact.",
              true
            );
            return;
          }

          const data = payload.data;
          if (data.aim) document.getElementById("progAimInput").value = data.aim;
          if (data.problem_statement) document.getElementById("progProblemInput").value = data.problem_statement;
          if (data.algorithm) document.getElementById("progAlgorithmInput").value = data.algorithm;
          if (data.variables_and_functions) document.getElementById("progVarsInput").value = data.variables_and_functions;
          if (data.loops_and_conditions) document.getElementById("progLoopsInput").value = data.loops_and_conditions;
          if (data.execution_walkthrough) document.getElementById("progWalkthroughInput").value = data.execution_walkthrough;
          if (data.sample_input !== undefined) document.getElementById("progSampleInput").value = data.sample_input;
          if (data.expected_output !== undefined) document.getElementById("progOutputInput").value = data.expected_output;
          if (data.time_complexity) document.getElementById("progTimeCompInput").value = data.time_complexity;
          if (data.time_complexity_reasoning) document.getElementById("progTimeReasonInput").value = data.time_complexity_reasoning;
          if (data.space_complexity) document.getElementById("progSpaceCompInput").value = data.space_complexity;
          if (data.space_complexity_reasoning) document.getElementById("progSpaceReasonInput").value = data.space_complexity_reasoning;

          if (listEl && Array.isArray(data.line_explanations)) {
            listEl.innerHTML = "";
            data.line_explanations.forEach(function (item) {
              listEl.appendChild(createExplanationRow(item.start_line, item.end_line, item.explanation));
            });
            serializeInlineExplanations();
          }

          if (hiddenVivaInput && Array.isArray(data.viva_questions)) {
            hiddenVivaInput.value = JSON.stringify(data.viva_questions);
            const vivaCount = document.getElementById("vivaCountBadge");
            const vivaList = document.getElementById("vivaPreviewList");
            if (vivaCount) vivaCount.textContent = data.viva_questions.length + " generated";
            if (vivaList) {
              vivaList.innerHTML = "";
              data.viva_questions.forEach(function (qa, idx) {
                const card = document.createElement("div");
                card.className = "lm-card p-2";
                card.innerHTML =
                  "<strong>Q" +
                  (idx + 1) +
                  ". " +
                  escapeText(qa.question) +
                  '</strong><div style="color: var(--lm-text-muted);">' +
                  escapeText(qa.answer) +
                  "</div>";
                vivaList.appendChild(card);
              });
            }
          }

          showAiFeedback(
            "success",
            "AI explanation generated! Review or edit any line below, then click Save as Draft or Publish Program.",
            false
          );
        } catch (err) {
          showAiFeedback(
            "danger",
            "Network error contacting AI service. Existing explanations were preserved; please retry or enter manually.",
            true
          );
        } finally {
          if (generateBtn) generateBtn.disabled = false;
          if (regenerateBtn) regenerateBtn.disabled = false;
        }
      }

      if (generateBtn) {
        generateBtn.addEventListener("click", function () {
          triggerAiGeneration(false);
        });
      }
      if (regenerateBtn) {
        regenerateBtn.addEventListener("click", function () {
          triggerAiGeneration(true);
        });
      }
      if (retryBtn) {
        retryBtn.addEventListener("click", function () {
          triggerAiGeneration(false);
        });
      }
    }

    // 6. Regenerate AI directly from Dedicated Explanations Page
    const regenSavedBtn = document.getElementById("regenerateSavedProgramAiBtn");
    if (regenSavedBtn) {
      regenSavedBtn.addEventListener("click", async function () {
        if (!window.confirm("Replace existing line explanations with a fresh Gemini AI generation?")) {
          return;
        }
        const statusEl = document.getElementById("explanationsAiStatus");
        const sourceCode = document.getElementById("savedProgramSourceCode")?.value || "";
        regenSavedBtn.disabled = true;
        if (statusEl) {
          statusEl.className = "alert alert-info py-2 small mb-3";
          statusEl.textContent = "Regenerating explanations with Gemini AI...";
        }

        try {
          const resp = await fetch(regenSavedBtn.getAttribute("data-endpoint"), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": regenSavedBtn.getAttribute("data-csrf") || "",
              Accept: "application/json",
            },
            body: JSON.stringify({
              program_id: parseInt(regenSavedBtn.getAttribute("data-program-id"), 10),
              title: regenSavedBtn.getAttribute("data-title"),
              programming_language: regenSavedBtn.getAttribute("data-lang"),
              source_code: sourceCode,
              save_to_db: true,
            }),
          });
          const payload = await resp.json().catch(function () {
            return { error: "Unexpected response." };
          });
          if (!resp.ok || !payload.ok) {
            if (statusEl) {
              statusEl.className = "alert alert-danger py-2 small mb-3";
              statusEl.textContent = payload.error || "AI regeneration failed. Existing explanations were kept intact.";
            }
          } else {
            window.location.reload();
          }
        } catch (err) {
          if (statusEl) {
            statusEl.className = "alert alert-danger py-2 small mb-3";
            statusEl.textContent = "Network error while regenerating explanations. Existing explanations were kept intact.";
          }
        } finally {
          regenSavedBtn.disabled = false;
        }
      });
    }
  });
})();
