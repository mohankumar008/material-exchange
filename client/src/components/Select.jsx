import { Children, isValidElement, useEffect, useRef, useState } from "react";

// Drop-in replacement for <select>: same props, same <option> children.
// onChange receives { target: { name, value } } like a normal change event.
export default function Select({
  id,
  name,
  value,
  onChange,
  disabled,
  className = "",
  children,
}) {
  const options = Children.toArray(children)
    .filter(isValidElement)
    .map((c) => ({
      value: String(c.props.value ?? ""),
      label: c.props.children,
      disabled: !!c.props.disabled,
    }));

  const wrapRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState({ up: false, right: false });

  const current = options.findIndex((o) => o.value === String(value ?? ""));

  const openPanel = () => {
    if (disabled) return;
    const r = wrapRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    setPlacement({
      // Open upwards when there is no room below
      up: below < 270 && r.top > below,
      // Open towards the left when the panel would run off the right edge
      right: r.left + Math.max(r.width, 200) > window.innerWidth - 12,
    });
    setActive(current >= 0 ? current : 0);
    setOpen(true);
  };

  const choose = (i) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange?.({ target: { name, value: o.value } });
    setOpen(false);
  };

  // Close when the user taps or clicks anywhere outside
  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [open]);

  // Keep the highlighted option visible while using the keyboard
  useEffect(() => {
    if (open) {
      listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active]);

  const move = (dir) => {
    let i = active;
    for (let n = 0; n < options.length; n++) {
      i = (i + dir + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActive(i);
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        open ? move(1) : openPanel();
        break;
      case "ArrowUp":
        e.preventDefault();
        open ? move(-1) : openPanel();
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setActive(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActive(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        open ? choose(active) : openPanel();
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
    }
  };

  const selectedLabel = current >= 0 ? options[current].label : "";

  return (
    <div
      ref={wrapRef}
      className={
        "select" + (open ? " open" : "") + (className ? " " + className : "")
      }
    >
      <button
        type="button"
        id={id}
        className="select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openPanel())}
        onKeyDown={onKeyDown}
        onKeyUp={(e) => e.key === " " && e.preventDefault()}
      >
        <span className="select-label">{selectedLabel}</span>
        <svg
          className="select-chevron"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className={
            "select-panel" +
            (placement.up ? " up" : "") +
            (placement.right ? " right" : "")
          }
        >
          {options.map((o, i) => (
            <li
              key={`${o.value}-${i}`}
              role="option"
              aria-selected={i === current}
              className={
                "select-option" +
                (i === active ? " active" : "") +
                (i === current ? " selected" : "") +
                (o.disabled ? " disabled" : "")
              }
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span className="select-label">{o.label}</span>
              {i === current && (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12l5 5 9-10" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
