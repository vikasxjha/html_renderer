console.log("Script file loaded successfully!");

class HTMLDecoderRenderer {
  constructor() {
    console.log("HTMLDecoderRenderer constructor called");
    this.initializeElements();
    this.bindEvents();
    this.currentEncodingType = "auto";
    console.log("HTMLDecoderRenderer initialization complete");
  }

  initializeElements() {
    this.inputTabs = document.querySelectorAll('[data-tab="input"]');
    this.outputTabs = document.querySelectorAll('[data-tab="output"]');
    this.inputText = document.getElementById("input-text");
    this.fileInput = document.getElementById("file-input");
    this.fileUpload = document.getElementById("file-upload");
    this.encodingSelect = document.getElementById("encoding-select");
    this.decodeBtn = document.getElementById("decode-btn");
    this.previewFrame = document.getElementById("preview-frame");
    this.rawOutput = document.getElementById("raw-output");
    this.detectionResult = document.getElementById("detection-result");
    this.statusBar = document.getElementById("status-message");
  }

  bindEvents() {
    let inputTimeout;

    // Tab switching
    this.inputTabs.forEach((tab) => {
      tab.addEventListener("click", (e) => this.switchTab(e, "input"));
    });

    this.outputTabs.forEach((tab) => {
      tab.addEventListener("click", (e) => this.switchTab(e, "output"));
    });

    // File upload
    this.fileUpload.addEventListener("click", () => this.fileInput.click());
    this.fileInput.addEventListener("change", (e) => this.handleFileUpload(e));

    // Drag and drop
    this.fileUpload.addEventListener("dragover", (e) => this.handleDragOver(e));
    this.fileUpload.addEventListener("dragleave", (e) =>
      this.handleDragLeave(e)
    );
    this.fileUpload.addEventListener("drop", (e) => this.handleDrop(e));

    // Encoding selection
    this.encodingSelect.addEventListener("change", () => {
      this.currentEncodingType = this.encodingSelect.value;
      if (this.inputText.value.trim()) {
        if (this.currentEncodingType === "auto") {
          this.autoDetectEncoding();
        } else {
          this.updateDetectionResult();
        }
      }
    });

    // Auto-detect on input with debounce
    this.inputText.addEventListener("input", () => {
      clearTimeout(inputTimeout);
      inputTimeout = setTimeout(() => {
        if (this.inputText.value.trim()) {
          this.autoDetectEncoding();
        }
      }, 500);
    });

    // Decode button
    console.log("Binding decode button event listener");
    this.decodeBtn.addEventListener("click", () => this.decodeAndRender());

    // Enter key in textarea
    this.inputText.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.key === "Enter") {
        this.decodeAndRender();
      }
    });
  }

  switchTab(event, section) {
    const clickedTab = event.target;
    const targetId = clickedTab.getAttribute("data-target");

    // Update active tab
    const tabGroup = section === "input" ? this.inputTabs : this.outputTabs;
    tabGroup.forEach((tab) => tab.classList.remove("active"));
    clickedTab.classList.add("active");

    // Show target content
    const allContent = document.querySelectorAll(
      `.tab-content[id$="${section === "input" ? "tab" : "-tab"}"]`
    );
    allContent.forEach((content) => content.classList.remove("active"));

    const targetContent = document.getElementById(targetId);
    if (targetContent) {
      targetContent.classList.add("active");
    }

    // Update input method
    if (section === "input") {
      this.currentInputMethod = targetId === "text-tab" ? "text" : "file";
    }
  }

  handleFileUpload(event) {
    const file = event.target.files[0];
    if (file) {
      this.readFile(file);
    }
  }

  handleDragOver(event) {
    event.preventDefault();
    this.fileUpload.classList.add("dragover");
  }

  handleDragLeave(event) {
    event.preventDefault();
    this.fileUpload.classList.remove("dragover");
  }

  handleDrop(event) {
    event.preventDefault();
    this.fileUpload.classList.remove("dragover");

    const files = event.dataTransfer.files;
    if (files.length > 0) {
      this.readFile(files[0]);
    }
  }

  readFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      this.inputText.value = e.target.result;
      this.updateStatus(`File "${file.name}" loaded successfully`);
      this.autoDetectEncoding();

      // Switch to textarea tab to show the loaded content
      this.inputTabs[0].click();
    };
    reader.onerror = () => {
      this.updateStatus("Error reading file", "error");
    };
    reader.readAsText(file);
  }

  autoDetectEncoding() {
    const input = this.inputText.value.trim();
    if (!input) return;

    let detectedType = "unknown";

    // Debug logging
    console.log("Auto-detecting encoding for input length:", input.length);
    console.log("First 100 chars:", input.substring(0, 100));
    console.log("Has Unicode escapes:", this.hasUnicodeEscapes(input));

    // Check for Unicode escapes
    if (this.hasUnicodeEscapes(input)) {
      detectedType = "unicode";
    }
    // Check for Base64
    else if (this.isBase64(input)) {
      detectedType = "base64";
    }
    // Check for HTML entities
    else if (this.hasHtmlEntities(input)) {
      detectedType = "html-entities";
    }
    // Check for URI encoding
    else if (this.hasUriEncoding(input)) {
      detectedType = "uri";
    }
    // Check if it's already valid HTML
    else if (this.isValidHTML(input)) {
      detectedType = "html";
    }

    console.log("Final detected type:", detectedType);
    this.updateDetectionResult(detectedType);

    // Auto-select the detected encoding if we're in auto mode
    if (
      this.currentEncodingType === "auto" &&
      detectedType !== "unknown" &&
      detectedType !== "html"
    ) {
      this.encodingSelect.value = detectedType;
      this.currentEncodingType = detectedType;
    }
  }

  isBase64(str) {
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    return (
      str.length % 4 === 0 &&
      base64Regex.test(str) &&
      str.length > 10 &&
      !str.includes(" ") &&
      !str.includes("<") &&
      !str.includes(">")
    );
  }

  hasHtmlEntities(str) {
    const entityRegex = /&[a-zA-Z][a-zA-Z0-9]*;|&#[0-9]+;|&#x[0-9a-fA-F]+;/;
    return entityRegex.test(str);
  }

  hasUnicodeEscapes(str) {
    const unicodeRegex = /\\u[0-9a-fA-F]{4}/;
    return unicodeRegex.test(str);
  }

  hasUriEncoding(str) {
    const uriRegex = /%[0-9a-fA-F]{2}/;
    return uriRegex.test(str) && str.includes("%3C"); // %3C is '<' encoded
  }

  isValidHTML(str) {
    const htmlRegex = /<[^>]+>/;
    return htmlRegex.test(str);
  }

  decodeAndRender() {
    console.log("Decode button clicked!");
    const input = this.inputText.value.trim();
    console.log("Input length:", input.length);
    console.log("Input preview:", input.substring(0, 100));

    if (!input) {
      this.updateStatus("Please enter some content to decode", "error");
      return;
    }

    this.updateStatus("Decoding...", "loading");
    this.decodeBtn.classList.add("loading");

    try {
      // Determine encoding type
      const encodingType =
        this.currentEncodingType === "auto"
          ? this.detectEncodingType(input)
          : this.currentEncodingType;

      console.log("Detected encoding type:", encodingType);

      let decodedHtml;

      switch (encodingType) {
        case "unicode":
          decodedHtml = this.decodeUnicodeEscapes(input);
          break;
        case "base64":
          decodedHtml = this.decodeBase64(input);
          break;
        case "html-entities":
          decodedHtml = this.decodeHtmlEntities(input);
          break;
        case "uri":
          decodedHtml = this.decodeUri(input);
          break;
        default:
          decodedHtml = input; // Already HTML or unknown format
          break;
      }

      // Render the output
      this.renderOutput(decodedHtml, encodingType);
      this.updateStatus(
        `Successfully decoded ${encodingType} content (${this.formatFileSize(
          decodedHtml.length
        )})`
      );

      // Switch to rendered tab
      this.outputTabs[0].click();
    } catch (error) {
      this.updateStatus(`Decoding failed: ${error.message}`, "error");
      console.error("Decoding error:", error);
    } finally {
      this.decodeBtn.classList.remove("loading");
    }
  }

  detectEncodingType(input) {
    if (this.hasUnicodeEscapes(input)) return "unicode";
    if (this.isBase64(input)) return "base64";
    if (this.hasHtmlEntities(input)) return "html-entities";
    if (this.hasUriEncoding(input)) return "uri";
    return "html";
  }

  decodeBase64(input) {
    try {
      return atob(input);
    } catch (error) {
      throw new Error("Invalid Base64 encoding");
    }
  }

  decodeHtmlEntities(input) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = input;
    return textarea.value;
  }

  decodeUnicodeEscapes(text) {
    try {
      console.log("Starting Unicode decode...");

      // Replace Unicode escape sequences like \u003c with actual characters
      let decoded = text.replace(/\\u([0-9a-fA-F]{4})/g, (match, hex) => {
        const charCode = parseInt(hex, 16);
        const char = String.fromCharCode(charCode);
        return char;
      });

      console.log("Unicode decode completed, length:", decoded.length);
      return decoded;
    } catch (error) {
      console.error("Unicode decode error:", error);
      throw new Error("Failed to decode Unicode escapes: " + error.message);
    }
  }

  decodeUri(input) {
    try {
      return decodeURIComponent(input);
    } catch (error) {
      throw new Error("Invalid URI encoding");
    }
  }

  renderOutput(html, encodingType) {
    // Update detection result
    this.updateDetectionResult(encodingType);

    // Render in iframe
    this.renderInFrame(html);

    // Show raw HTML in code view
    this.rawOutput.textContent = html;
  }

  renderInFrame(html) {
    try {
      const iframe = this.previewFrame;

      // Clean up problematic characters that might cause syntax errors
      let cleanHtml = html;

      // Fix common issues with decoded content
      cleanHtml = cleanHtml.replace(/\\"/g, '"'); // Fix escaped quotes
      cleanHtml = cleanHtml.replace(/\\'/g, "'"); // Fix escaped single quotes
      cleanHtml = cleanHtml.replace(/\\\\/g, "\\"); // Fix double backslashes

      // Add some basic styling if it's missing and it's an ad
      if (
        !cleanHtml.includes("<style>") &&
        !cleanHtml.includes("stylesheet") &&
        cleanHtml.includes("google")
      ) {
        const basicStyle = `
          <style>
            body { 
              font-family: Arial, sans-serif; 
              margin: 0; 
              padding: 10px; 
              background: white;
            } 
            .ad-container, div[data-ad] { 
              border: 1px solid #ddd; 
              padding: 10px; 
              margin: 5px;
              background: white;
            }
            img { max-width: 100%; height: auto; }
            a { color: #1a73e8; text-decoration: none; }
            a:hover { text-decoration: underline; }
            .error-notice {
              background: #fff3cd;
              border: 1px solid #ffeaa7;
              padding: 10px;
              margin: 10px 0;
              border-radius: 4px;
            }
          </style>`;
        cleanHtml = cleanHtml.replace("<head>", "<head>" + basicStyle);
      }

      // Add error handling script to prevent syntax errors from breaking the page
      const errorHandlingScript = `
        <script>
        window.addEventListener('error', function(e) {
          console.log('Script error caught:', e.message);
          return true; // Prevent error from bubbling up
        });
        </script>`;

      if (cleanHtml.includes("</head>")) {
        cleanHtml = cleanHtml.replace(
          "</head>",
          errorHandlingScript + "</head>"
        );
      } else if (cleanHtml.includes("<body>")) {
        cleanHtml = cleanHtml.replace("<body>", "<body>" + errorHandlingScript);
      }

      // Use srcdoc for better sandbox compatibility
      iframe.srcdoc = cleanHtml;

      // Add error handling for iframe content
      iframe.onload = () => {
        console.log("Iframe loaded successfully");
      };

      iframe.onerror = (error) => {
        console.error("Iframe error:", error);
        this.createSafePreview(html);
      };

      // Fallback for older browsers
      if (!iframe.srcdoc) {
        const doc = iframe.contentDocument || iframe.contentWindow.document;
        doc.open();
        doc.write(cleanHtml);
        doc.close();
      }
    } catch (error) {
      console.error("Failed to render in iframe:", error);
      // Fallback: create a safe preview
      this.createSafePreview(html);
    }
  }

  createSafePreview(html) {
    const iframe = this.previewFrame;
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .error { color: #d93025; }
            .preview { border: 1px solid #ccc; padding: 10px; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="error">
            ⚠️ Could not render HTML safely. Showing text content only:
          </div>
          <div class="preview">
            ${html.replace(/</g, "&lt;").replace(/>/g, "&gt;")}
          </div>
        </body>
      </html>
    `);
    doc.close();
  }

  updateStatus(message, type = "info") {
    this.statusBar.textContent = message;
    this.statusBar.className = `status ${type}`;

    if (type === "error" || type === "success") {
      setTimeout(() => {
        this.statusBar.textContent = "";
        this.statusBar.className = "status";
      }, 5000);
    }
  }

  updateDetectionResult(detectedType = "") {
    if (detectedType) {
      const typeNames = {
        unicode: "Unicode Escapes",
        base64: "Base64 Encoding",
        "html-entities": "HTML Entities",
        uri: "URI Encoding",
        html: "Plain HTML",
        unknown: "Unknown Format",
      };
      this.detectionResult.textContent = `Detected: ${
        typeNames[detectedType] || detectedType
      }`;
    } else {
      this.detectionResult.textContent = "";
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}

// Initialize the app when the DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  console.log("DOM content loaded, initializing app...");
  new HTMLDecoderRenderer();
});

console.log("End of script file reached");
