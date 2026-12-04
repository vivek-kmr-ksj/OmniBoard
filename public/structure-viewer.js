import SmilesDrawer from './vendor/smiles-drawer/drawer.js';

const examples = [
  ['Ethanol', 'CCO'],
  ['Ethanoic acid', 'CC(=O)O'],
  ['Benzene', 'c1ccccc1'],
  ['Alanine (unspecified stereochemistry)', 'CC(N)C(=O)O']
];

export function mountStructures(region) {
  region.innerHTML = `<a href="#chemstudio">‹ Chemistry laboratory</a>
    <h1>Molecular structures</h1>
    <p>Choose a molecule or enter its SMILES notation to draw its atoms and bonds.</p>
    <section class="pane"><label>Example <select></select></label>
    <form class="row"><label>SMILES <input required maxlength="200" spellcheck="false" autocomplete="off"></label>
    <button class="btn primary">Draw structure</button></form>
    <p role="status"></p><div class="structure-figure"></div></section>`;
  const select = region.querySelector('select');
  const input = region.querySelector('input');
  const status = region.querySelector('[role=status]');
  const figure = region.querySelector('.structure-figure');
  select.add(new Option('Custom structure', ''));
  for (const [name, notation] of examples) select.add(new Option(name, notation));

  function draw() {
    const notation = input.value.trim();
    const example = examples.find(([, value]) => value === notation);
    select.value = example ? notation : '';
    figure.replaceChildren();
    try {
      const tree = SmilesDrawer.Parser.parse(notation);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      figure.append(svg);
      new SmilesDrawer.SvgDrawer({ width: 400, height: 280 }).draw(tree, svg, 'light');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', example?.[0] || 'Custom molecular structure');
      status.textContent = example?.[0] || 'Custom structure';
    } catch {
      figure.replaceChildren();
      status.textContent = 'Could not draw this notation. Check the atom symbols, brackets and ring numbers.';
    }
  }

  region.querySelector('form').onsubmit = event => { event.preventDefault(); draw(); };
  select.onchange = () => {
    input.value = select.value;
    if (input.value) draw();
    else { figure.replaceChildren(); status.textContent = ''; input.focus(); }
  };
  input.oninput = () => { select.value = ''; };
  input.value = examples[0][1];
  draw();
}
