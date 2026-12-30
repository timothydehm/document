// Bringing in a file, by picking it or dropping it
// the project card shows one matter at a time: the project itself, checking it, or printing it

/* parcels and the aerial are drawn on the sheet like anything else */
const pickFile = (acc, f) => {
  const i = E('input', { type: 'file', accept: acc });
  i.style.display = 'none';
  i.onchange = () => {
    if (i.files[0]) f(i.files[0]);
    i.remove();
  };
  document.body.append(i);
  i.click();
};

const mapIn = async f => {
  try {
    const m = addParcels(await f.text());
    jump(ap);
    say(m + '');
  } catch (e) {
    say(e.message);
  }
};
// drop a file where it goes
stE.addEventListener('dragover', e => {
  if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault();
});
stE.addEventListener('drop', e => {
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  e.preventDefault();
  if (/\.(kml|geojson|json)$/i.test(f.name)) return mapIn(f);
  if (/\.js$/i.test(f.name))
    return f
      .text()
      .then(addAddon)
      .then(a => a && addonCard(a.err ? 'It wasn’t added. ' + a.err : ''));
  if (!/^image|pdf$/i.test(f.type)) return say('File type not supported.');
  bring(f);
});
