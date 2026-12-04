/* DCB — English presentation layer. Original JSON resources are unchanged. */
(function () {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  let dictionaryPromise;
  function dictionary() {
    if (!dictionaryPromise) {
      dictionaryPromise = fetch(new URL('translations.json', base))
        .then(response => {
          if (!response.ok) throw new Error('Translation dictionary: HTTP ' + response.status);
          return response.json();
        })
        .then(data => {
          if (!data || !data.values || typeof data.values !== 'object') throw new Error('Invalid translation dictionary');
          return data;
        })
        .catch(error => { dictionaryPromise = undefined; throw error; });
    }
    return dictionaryPromise;
  }
  function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
  function translate(value, dict, exportLabels = false, inAvailability = false) {
    if (typeof value === 'string') return own(dict.values, value) ? dict.values[value] : value;
    if (Array.isArray(value)) return value.map(item => translate(item, dict, exportLabels, inAvailability));
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [
        exportLabels && inAvailability && own(dict.historicalAvailabilityLabels, key) ? dict.historicalAvailabilityLabels[key] : key,
        key === 'name_bg' ? item : translate(item, dict, exportLabels, key === 'availability')
      ]));
    }
    return value;
  }
  async function readJSON(response, exportLabels = false) {
    const [data, dict] = await Promise.all([response.json(), dictionary()]);
    return translate(data, dict, exportLabels);
  }
  async function downloadEnglish(filename) {
    if (!/^[a-z0-9-]+\.json$/i.test(filename)) throw new Error('Invalid filename');
    const response = await fetch(new URL('../' + filename, base));
    if (!response.ok) throw new Error('Data: HTTP ' + response.status);
    const data = await readJSON(response, filename === 'historical-availability.json');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], {type: 'application/json;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/\.json$/i, '-en.json');
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  window.DCBLocale = Object.freeze({readJSON, downloadEnglish});
})();
