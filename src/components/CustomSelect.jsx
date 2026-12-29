import { useCallback, useEffect, useId, useRef, useState } from 'react';

const OPEN_EVENT = 'me-custom-select-open';

/**
 * Reusable classic-museum custom dropdown.
 * - Opens ONLY on click/tap or keyboard (never on hover).
 * - Always opens downward; smoothly scrolls if space below is tight.
 * - Only one dropdown can be open at a time across the entire page.
 * - Full keyboard navigation (Tab, ArrowUp, ArrowDown, Home, End, Enter, Escape) + ARIA.
 *
 * options: Array<{ value: string, label: string, disabled?: boolean }>
 */
export default function CustomSelect({
  id,
  name,
  value = '',
  onChange,
  options = [],
  placeholder = 'Select an option',
  ariaLabel,
  className = '',
  required = false,
  disabled = false,
}) {
  const autoId = useId();
  const controlId = id || `custom-select-${autoId}`;
  const listboxId = `${controlId}-listbox`;

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [maxHeight, setMaxHeight] = useState(260);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const displayLabel = selectedOption ? selectedOption.label : placeholder;
  const isPlaceholder = !selectedOption || (selectedOption.value === '' && selectedOption.disabled);

  const computeAvailableSpace = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return 260;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = Math.floor(window.innerHeight - rect.bottom - 18);
    return Math.max(140, Math.min(280, spaceBelow));
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    // Close any other open CustomSelect instance
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: controlId }));

    const trigger = triggerRef.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 18;
      if (spaceBelow < 180) {
        const delta = Math.min(220, 220 - spaceBelow);
        window.scrollBy({
          top: delta,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
        });
        setMaxHeight(Math.max(160, Math.min(280, spaceBelow + delta)));
      } else {
        setMaxHeight(computeAvailableSpace());
      }
    }

    const startIdx = selectedIndex >= 0 && !options[selectedIndex]?.disabled
      ? selectedIndex
      : options.findIndex((opt) => !opt.disabled);
    setActiveIndex(startIdx);
    setIsOpen(true);
  }, [computeAvailableSpace, controlId, disabled, options, selectedIndex]);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setActiveIndex(-1);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const selectOption = useCallback(
    (opt) => {
      if (!opt || opt.disabled) return;
      onChange?.(opt.value);
      closeMenu(true);
    },
    [closeMenu, onChange]
  );

  // Close when another CustomSelect opens
  useEffect(() => {
    const onOtherOpen = (event) => {
      if (event.detail !== controlId) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    window.addEventListener(OPEN_EVENT, onOtherOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOtherOpen);
  }, [controlId]);

  // Close on click outside or resize while open
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutside = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        closeMenu(false);
      }
    };
    const handleResize = () => setMaxHeight(computeAvailableSpace());

    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize);
    };
  }, [closeMenu, computeAvailableSpace, isOpen]);

  // Keep highlighted option scrolled into view inside the listbox
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-option-index="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const moveActive = (dir) => {
    if (options.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + dir + options.length) % options.length;
      if (!options[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    switch (event.key) {
      case 'Escape':
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu(true);
        }
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (!isOpen) openMenu();
        else moveActive(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!isOpen) openMenu();
        else moveActive(-1);
        break;
      case 'Home':
        if (isOpen) {
          event.preventDefault();
          const first = options.findIndex((o) => !o.disabled);
          if (first >= 0) setActiveIndex(first);
        }
        break;
      case 'End':
        if (isOpen) {
          event.preventDefault();
          for (let i = options.length - 1; i >= 0; i -= 1) {
            if (!options[i]?.disabled) {
              setActiveIndex(i);
              break;
            }
          }
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (activeIndex >= 0 && options[activeIndex]) {
          selectOption(options[activeIndex]);
        }
        break;
      case 'Tab':
        if (isOpen) closeMenu(false);
        break;
      default:
        break;
    }
  };

  const activeDescendantId =
    isOpen && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div
      ref={rootRef}
      className={`cselect ${isOpen ? 'is-open' : ''} ${className}`.trim()}
    >
      {name && (
        <input
          type="text"
          name={name}
          value={value}
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
          className="cselect-native-proxy"
        />
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        className={`cselect-trigger ${isPlaceholder ? 'is-placeholder' : ''}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu(false) : openMenu())}
        onKeyDown={handleKeyDown}
      >
        <span className="cselect-value">{displayLabel}</span>
        <svg
          className="cselect-chevron"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel || placeholder}
          className="cselect-menu"
          style={{ maxHeight: `${maxHeight}px` }}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value && !opt.disabled;
            const isActive = idx === activeIndex;
            return (
              <li
                key={`${opt.value}-${idx}`}
                id={`${listboxId}-opt-${idx}`}
                data-option-index={idx}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                className={[
                  'cselect-option',
                  isSelected ? 'is-selected' : '',
                  isActive ? 'is-active' : '',
                  opt.disabled ? 'is-disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIndex(idx);
                }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  selectOption(opt);
                }}
              >
                <span className="cselect-option-label">{opt.label}</span>
                {isSelected && (
                  <svg
                    className="cselect-check"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
