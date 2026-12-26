import { useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_LANG_KEY = 'museum-explorer-lang';
const STORAGE_MY_LANGS_KEY = 'museum-explorer-my-langs';

/**
 * Only these 10 languages appear in the default list, sorted A to Z.
 */
const DEFAULT_LANG_CODES = [
  'ar',    // Arabic
  'zh-CN', // Chinese (Simplified)
  'en',    // English
  'fr',    // French
  'de',    // German
  'hi',    // Hindi
  'ja',    // Japanese
  'pt',    // Portuguese
  'ru',    // Russian
  'es',    // Spanish
];

/**
 * Full catalogue of languages supported by the free GTranslate widget,
 * tagged with countries so users can search by language OR country name.
 */
const ALL_LANGUAGES = [
  { code: 'af', name: 'Afrikaans', native: 'Afrikaans', countries: 'South Africa Namibia' },
  { code: 'sq', name: 'Albanian', native: 'Shqip', countries: 'Albania Kosovo' },
  { code: 'am', name: 'Amharic', native: 'አማርኛ', countries: 'Ethiopia' },
  { code: 'ar', name: 'Arabic', native: 'العربية', countries: 'Egypt Morocco Saudi Arabia UAE Iraq Syria Jordan' },
  { code: 'hy', name: 'Armenian', native: 'Հայերեն', countries: 'Armenia' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', countries: 'India Assam' },
  { code: 'az', name: 'Azerbaijani', native: 'Azərbaycan', countries: 'Azerbaijan' },
  { code: 'eu', name: 'Basque', native: 'Euskara', countries: 'Spain France' },
  { code: 'be', name: 'Belarusian', native: 'Беларуская', countries: 'Belarus' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', countries: 'India Bangladesh' },
  { code: 'bho', name: 'Bhojpuri', native: 'भोजपुरी', countries: 'India Nepal' },
  { code: 'bs', name: 'Bosnian', native: 'Bosanski', countries: 'Bosnia Herzegovina' },
  { code: 'bg', name: 'Bulgarian', native: 'Български', countries: 'Bulgaria' },
  { code: 'ca', name: 'Catalan', native: 'Català', countries: 'Spain Andorra' },
  { code: 'ceb', name: 'Cebuano', native: 'Cebuano', countries: 'Philippines' },
  { code: 'ny', name: 'Chichewa', native: 'Chichewa', countries: 'Malawi Zambia' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', native: '简体中文', countries: 'China Singapore' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', native: '繁體中文', countries: 'Taiwan Hong Kong' },
  { code: 'co', name: 'Corsican', native: 'Corsu', countries: 'France' },
  { code: 'hr', name: 'Croatian', native: 'Hrvatski', countries: 'Croatia' },
  { code: 'cs', name: 'Czech', native: 'Čeština', countries: 'Czechia Czech Republic' },
  { code: 'da', name: 'Danish', native: 'Dansk', countries: 'Denmark' },
  { code: 'doi', name: 'Dogri', native: 'डोगरी', countries: 'India Jammu' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands', countries: 'Netherlands Belgium' },
  { code: 'en', name: 'English', native: 'English', countries: 'United Kingdom USA United States Australia Canada India' },
  { code: 'eo', name: 'Esperanto', native: 'Esperanto', countries: 'International' },
  { code: 'et', name: 'Estonian', native: 'Eesti', countries: 'Estonia' },
  { code: 'tl', name: 'Filipino', native: 'Filipino', countries: 'Philippines' },
  { code: 'fi', name: 'Finnish', native: 'Suomi', countries: 'Finland' },
  { code: 'fr', name: 'French', native: 'Français', countries: 'France Belgium Canada Switzerland' },
  { code: 'fy', name: 'Frisian', native: 'Frysk', countries: 'Netherlands' },
  { code: 'gl', name: 'Galician', native: 'Galego', countries: 'Spain' },
  { code: 'ka', name: 'Georgian', native: 'ქართული', countries: 'Georgia' },
  { code: 'de', name: 'German', native: 'Deutsch', countries: 'Germany Austria Switzerland' },
  { code: 'el', name: 'Greek', native: 'Ελληνικά', countries: 'Greece Cyprus' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', countries: 'India Gujarat' },
  { code: 'ht', name: 'Haitian Creole', native: 'Kreyòl Ayisyen', countries: 'Haiti' },
  { code: 'ha', name: 'Hausa', native: 'Hausa', countries: 'Nigeria Niger' },
  { code: 'haw', name: 'Hawaiian', native: 'ʻŌlelo Hawaiʻi', countries: 'USA Hawaii' },
  { code: 'iw', name: 'Hebrew', native: 'עברית', countries: 'Israel' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', countries: 'India' },
  { code: 'hmn', name: 'Hmong', native: 'Hmoob', countries: 'Laos Vietnam Thailand' },
  { code: 'hu', name: 'Hungarian', native: 'Magyar', countries: 'Hungary' },
  { code: 'is', name: 'Icelandic', native: 'Íslenska', countries: 'Iceland' },
  { code: 'ig', name: 'Igbo', native: 'Igbo', countries: 'Nigeria' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', countries: 'Indonesia' },
  { code: 'ga', name: 'Irish', native: 'Gaeilge', countries: 'Ireland' },
  { code: 'it', name: 'Italian', native: 'Italiano', countries: 'Italy Switzerland' },
  { code: 'ja', name: 'Japanese', native: '日本語', countries: 'Japan' },
  { code: 'jw', name: 'Javanese', native: 'Basa Jawa', countries: 'Indonesia' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', countries: 'India Karnataka' },
  { code: 'kk', name: 'Kazakh', native: 'Қазақша', countries: 'Kazakhstan' },
  { code: 'km', name: 'Khmer', native: 'ខ្មែរ', countries: 'Cambodia' },
  { code: 'rw', name: 'Kinyarwanda', native: 'Kinyarwanda', countries: 'Rwanda' },
  { code: 'gom', name: 'Konkani', native: 'कोंकणी', countries: 'India Goa' },
  { code: 'ko', name: 'Korean', native: '한국어', countries: 'Korea South Korea' },
  { code: 'ku', name: 'Kurdish', native: 'Kurdî', countries: 'Iraq Turkey Iran Syria' },
  { code: 'ky', name: 'Kyrgyz', native: 'Кыргызча', countries: 'Kyrgyzstan' },
  { code: 'lo', name: 'Lao', native: 'ລາວ', countries: 'Laos' },
  { code: 'la', name: 'Latin', native: 'Latina', countries: 'Rome Vatican Italy' },
  { code: 'lv', name: 'Latvian', native: 'Latviešu', countries: 'Latvia' },
  { code: 'lt', name: 'Lithuanian', native: 'Lietuvių', countries: 'Lithuania' },
  { code: 'lb', name: 'Luxembourgish', native: 'Lëtzebuergesch', countries: 'Luxembourg' },
  { code: 'mk', name: 'Macedonian', native: 'Македонски', countries: 'North Macedonia' },
  { code: 'mai', name: 'Maithili', native: 'मैथिली', countries: 'India Nepal Bihar' },
  { code: 'mg', name: 'Malagasy', native: 'Malagasy', countries: 'Madagascar' },
  { code: 'ms', name: 'Malay', native: 'Bahasa Melayu', countries: 'Malaysia Brunei Singapore' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', countries: 'India Kerala' },
  { code: 'mt', name: 'Maltese', native: 'Malti', countries: 'Malta' },
  { code: 'mni-Mtei', name: 'Manipuri (Meitei)', native: 'মৈতৈলোন্', countries: 'India Manipur' },
  { code: 'mi', name: 'Maori', native: 'Māori', countries: 'New Zealand' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', countries: 'India Maharashtra' },
  { code: 'mn', name: 'Mongolian', native: 'Монгол', countries: 'Mongolia' },
  { code: 'my', name: 'Myanmar (Burmese)', native: 'မြန်မာ', countries: 'Myanmar Burma' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', countries: 'Nepal India' },
  { code: 'no', name: 'Norwegian', native: 'Norsk', countries: 'Norway' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', countries: 'India Odisha' },
  { code: 'ps', name: 'Pashto', native: 'پښتو', countries: 'Afghanistan Pakistan' },
  { code: 'fa', name: 'Persian', native: 'فارسی', countries: 'Iran Afghanistan' },
  { code: 'pl', name: 'Polish', native: 'Polski', countries: 'Poland' },
  { code: 'pt', name: 'Portuguese', native: 'Português', countries: 'Portugal Brazil' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', countries: 'India Pakistan Punjab' },
  { code: 'ro', name: 'Romanian', native: 'Română', countries: 'Romania Moldova' },
  { code: 'ru', name: 'Russian', native: 'Русский', countries: 'Russia' },
  { code: 'sm', name: 'Samoan', native: 'Gagana Samoa', countries: 'Samoa' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', countries: 'India' },
  { code: 'gd', name: 'Scots Gaelic', native: 'Gàidhlig', countries: 'Scotland UK' },
  { code: 'sr', name: 'Serbian', native: 'Српски', countries: 'Serbia' },
  { code: 'st', name: 'Sesotho', native: 'Sesotho', countries: 'Lesotho South Africa' },
  { code: 'sn', name: 'Shona', native: 'Shona', countries: 'Zimbabwe' },
  { code: 'sd', name: 'Sindhi', native: 'سنڌي', countries: 'Pakistan India' },
  { code: 'si', name: 'Sinhala', native: 'සිංහල', countries: 'Sri Lanka' },
  { code: 'sk', name: 'Slovak', native: 'Slovenčina', countries: 'Slovakia' },
  { code: 'sl', name: 'Slovenian', native: 'Slovenščina', countries: 'Slovenia' },
  { code: 'so', name: 'Somali', native: 'Soomaali', countries: 'Somalia' },
  { code: 'es', name: 'Spanish', native: 'Español', countries: 'Spain Mexico Peru Colombia Argentina Chile' },
  { code: 'su', name: 'Sundanese', native: 'Basa Sunda', countries: 'Indonesia' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', countries: 'Kenya Tanzania' },
  { code: 'sv', name: 'Swedish', native: 'Svenska', countries: 'Sweden' },
  { code: 'tg', name: 'Tajik', native: 'Тоҷикӣ', countries: 'Tajikistan' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', countries: 'India Sri Lanka Singapore' },
  { code: 'tt', name: 'Tatar', native: 'Татарча', countries: 'Russia' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', countries: 'India Telangana Andhra' },
  { code: 'th', name: 'Thai', native: 'ไทย', countries: 'Thailand' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', countries: 'Turkey' },
  { code: 'tk', name: 'Turkmen', native: 'Türkmençe', countries: 'Turkmenistan' },
  { code: 'uk', name: 'Ukrainian', native: 'Українська', countries: 'Ukraine' },
  { code: 'ur', name: 'Urdu', native: 'اردو', countries: 'Pakistan India' },
  { code: 'ug', name: 'Uyghur', native: 'ئۇيغۇرچە', countries: 'China' },
  { code: 'uz', name: 'Uzbek', native: 'Oʻzbekcha', countries: 'Uzbekistan' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', countries: 'Vietnam' },
  { code: 'cy', name: 'Welsh', native: 'Cymraeg', countries: 'Wales UK' },
  { code: 'xh', name: 'Xhosa', native: 'isiXhosa', countries: 'South Africa' },
  { code: 'yi', name: 'Yiddish', native: 'ייִדיש', countries: 'International' },
  { code: 'yo', name: 'Yoruba', native: 'Yorùbá', countries: 'Nigeria' },
  { code: 'zu', name: 'Zulu', native: 'isiZulu', countries: 'South Africa' },
];

const LANG_BY_CODE = new Map(ALL_LANGUAGES.map((l) => [l.code, l]));

function readStoredMyLangs() {
  try {
    const raw = localStorage.getItem(STORAGE_MY_LANGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((code) => LANG_BY_CODE.has(code) && !DEFAULT_LANG_CODES.includes(code))
      : [];
  } catch {
    return [];
  }
}

export default function LanguageSelector() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [myLangCodes, setMyLangCodes] = useState(readStoredMyLangs);
  const [activeLang, setActiveLang] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) || 'en';
    } catch {
      return 'en';
    }
  });
  const wrapRef = useRef(null);
  const searchRef = useRef(null);

  // Load official free GTranslate script ONLY when the menu is opened
  // or when the user already has a saved non-English language.
  const ensureGTranslateLoaded = () => {
    window.gtranslateSettings = {
      default_language: 'en',
      languages: ALL_LANGUAGES.map((l) => l.code),
      wrapper_selector: '.gtranslate_wrapper',
      native_language_names: true,
    };

    if (!document.getElementById('gtranslate-script')) {
      const script = document.createElement('script');
      script.id = 'gtranslate-script';
      script.src = 'https://cdn.gtranslate.net/widgets/latest/dropdown.js';
      script.defer = true;
      document.body.appendChild(script);
    }
  };

  useEffect(() => {
    if (open || activeLang !== 'en') {
      ensureGTranslateLoaded();
    }
  }, [open, activeLang]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const defaultLanguages = useMemo(
    () =>
      DEFAULT_LANG_CODES.map((code) => LANG_BY_CODE.get(code))
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const myLanguages = useMemo(
    () =>
      myLangCodes
        .map((code) => LANG_BY_CODE.get(code))
        .filter(Boolean)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [myLangCodes]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.native.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        l.countries.toLowerCase().includes(q)
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [query]);

  const currentLang = LANG_BY_CODE.get(activeLang) || LANG_BY_CODE.get('en');

  const saveMyLangs = (nextCodes) => {
    setMyLangCodes(nextCodes);
    try {
      localStorage.setItem(STORAGE_MY_LANGS_KEY, JSON.stringify(nextCodes));
    } catch {
      // Ignore storage errors
    }
  };

  const addMyLanguage = (code) => {
    if (DEFAULT_LANG_CODES.includes(code) || myLangCodes.includes(code)) return;
    saveMyLangs([...myLangCodes, code]);
  };

  const removeMyLanguage = (code) => {
    saveMyLangs(myLangCodes.filter((c) => c !== code));
  };

  const applyLanguage = (code) => {
    setActiveLang(code);
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, code);
    } catch {
      // Ignore storage errors
    }

    if (code === 'en') {
      // Clear googtrans cookie so the original English restores cleanly
      document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      document.cookie = `googtrans=; path=/; domain=${window.location.hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    }

    const gtSelect = document.querySelector('.gtranslate_wrapper select.gt_selector');
    if (gtSelect) {
      gtSelect.value = `en|${code}`;
      gtSelect.dispatchEvent(new Event('change'));
    } else if (typeof window.doGTranslate === 'function') {
      window.doGTranslate(`en|${code}`);
    } else if (code !== 'en') {
      document.cookie = `googtrans=/en/${code}; path=/`;
      window.location.reload();
    } else {
      window.location.reload();
    }
  };

  const isSearching = query.trim().length > 0;

  return (
    <div className="lang-selector notranslate" ref={wrapRef}>
      {/* Hidden official GTranslate mount container (never visible) */}
      <div className="gtranslate_wrapper gt-hidden" aria-hidden="true" />

      <button
        type="button"
        className="nav-lang-btn"
        aria-expanded={open}
        aria-label={`Choose language (current: ${currentLang.name})`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M3.5 9h17M3.5 15h17M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        <span className="nav-lang-label">{currentLang.name}</span>
      </button>

      {open && (
        <div className="lang-menu" role="dialog" aria-label="Select website language">
          <input
            ref={searchRef}
            type="search"
            className="lang-search"
            placeholder="Search any language or country"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="lang-scroll-area">
            {isSearching ? (
              <>
                <p className="lang-group-label">Search results</p>
                <ul className="lang-list" role="listbox">
                  {searchResults.map((lang) => {
                    const isDefault = DEFAULT_LANG_CODES.includes(lang.code);
                    const isSaved = myLangCodes.includes(lang.code);
                    return (
                      <li key={lang.code} className="lang-row">
                        <button
                          type="button"
                          role="option"
                          aria-selected={lang.code === activeLang}
                          className={`lang-option ${lang.code === activeLang ? 'is-active' : ''}`}
                          onClick={() => applyLanguage(lang.code)}
                        >
                          <span>{lang.name}</span>
                          <span className="lang-native">{lang.native}</span>
                        </button>
                        {!isDefault && !isSaved && (
                          <button
                            type="button"
                            className="lang-add-btn"
                            onClick={() => addMyLanguage(lang.code)}
                            aria-label={`Add ${lang.name} to My languages`}
                          >
                            Add
                          </button>
                        )}
                        {isSaved && (
                          <span className="lang-saved-tag">Added</span>
                        )}
                      </li>
                    );
                  })}
                  {searchResults.length === 0 && (
                    <li className="lang-empty">No matching language or country found.</li>
                  )}
                </ul>
              </>
            ) : (
              <>
                {myLanguages.length > 0 && (
                  <div className="lang-group">
                    <p className="lang-group-label">My languages</p>
                    <ul className="lang-list" role="listbox">
                      {myLanguages.map((lang) => (
                        <li key={lang.code} className="lang-row">
                          <button
                            type="button"
                            role="option"
                            aria-selected={lang.code === activeLang}
                            className={`lang-option ${lang.code === activeLang ? 'is-active' : ''}`}
                            onClick={() => applyLanguage(lang.code)}
                          >
                            <span>{lang.name}</span>
                            <span className="lang-native">{lang.native}</span>
                          </button>
                          <button
                            type="button"
                            className="lang-remove-btn"
                            onClick={() => removeMyLanguage(lang.code)}
                            aria-label={`Remove ${lang.name} from My languages`}
                            title="Remove"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="lang-group">
                  <p className="lang-group-label">Languages</p>
                  <ul className="lang-list" role="listbox">
                    {defaultLanguages.map((lang) => (
                      <li key={lang.code} className="lang-row">
                        <button
                          type="button"
                          role="option"
                          aria-selected={lang.code === activeLang}
                          className={`lang-option ${lang.code === activeLang ? 'is-active' : ''}`}
                          onClick={() => applyLanguage(lang.code)}
                        >
                          <span>{lang.name}</span>
                          <span className="lang-native">{lang.native}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
