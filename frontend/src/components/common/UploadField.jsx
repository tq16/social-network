import { useEffect, useId, useRef, useState } from "react";

function UploadIcon() {
  return (
    <svg className="upload-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 16V4m0 0L7 9m5-5 5 5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="upload-chip-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="m5 10 3.1 3.1L15 6.9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UploadField({
  name,
  accept,
  file,
  onChange,
  title = "Upload Image",
  hint = "Drag & Drop image here",
  buttonLabel = "Choose Image",
  disabled = false,
  className = "",
}) {
  const inputID = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileName = file?.name || "";

  useEffect(() => {
    if (!file && inputRef.current) {
      inputRef.current.value = "";
    }
  }, [file]);

  function openPicker() {
    if (!disabled) {
      inputRef.current?.click();
    }
  }

  function emitDroppedFile(droppedFile) {
    const input = inputRef.current;
    if (!input || !droppedFile) {
      return;
    }

    if (typeof DataTransfer !== "undefined") {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(droppedFile);
      input.files = dataTransfer.files;
      onChange?.({ target: input, currentTarget: input });
      return;
    }

    onChange?.({
      target: {
        name,
        type: "file",
        files: [droppedFile],
        value: "",
      },
    });
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    emitDroppedFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div
      className={[
        "upload-field",
        isDragging ? "is-dragging" : "",
        disabled ? "is-disabled" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onDragEnter={(event) => {
        event.preventDefault();
        if (!disabled) {
          setIsDragging(true);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) {
          setIsDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
      aria-disabled={disabled}
      aria-describedby={`${inputID}-status`}
    >
      <input
        ref={inputRef}
        id={inputID}
        className="upload-native-input"
        name={name}
        type="file"
        accept={accept}
        onChange={onChange}
        disabled={disabled}
        tabIndex={-1}
      />

      <div className="upload-copy">
        <span className="upload-title">{title}</span>
        <span className="upload-hint">{hint}</span>
      </div>

      <button className="upload-action" type="button" onClick={openPicker} disabled={disabled}>
        <UploadIcon />
        <span>{buttonLabel}</span>
      </button>

      <div className="upload-status" id={`${inputID}-status`}>
        {fileName ? (
          <span className="upload-file-chip">
            <CheckIcon />
            <span>{fileName}</span>
          </span>
        ) : (
          <span className="upload-empty">No file selected</span>
        )}
      </div>
    </div>
  );
}
