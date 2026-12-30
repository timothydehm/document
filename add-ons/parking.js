// A row of parking stalls. Type "parking 12", then click where the row starts and which way it runs
addon({
  name: 'Parking',
  by: 'Document',
  about: 'A row of 9 by 18 foot stalls, counted by the stall. Confirm the size with your local code.',
  materials: [
    {
      name: 'Parking stall',
      is: 'object',
      made_of: 'Paint',
      // open toward the drive
      drawing: [{ line: [[-4.5, -9], [-4.5, 9], [4.5, 9], [4.5, -9]] }]
    }
  ],
  commands: [
    {
      name: 'Parking',
      hint: 'how many stalls, like parking 12',
      draw(ask) {
        // with no number, as many as fit between the two clicks
        const count = Math.round(ask.numbers[0] || Math.max(1, Math.floor(ask.length / 9)));
        const shapes = [];
        for (let i = 0; i < count; i++) shapes.push({ what: 'Parking stall', at: [i * 9 + 4.5, 9] });
        return shapes;
      }
    }
  ]
});
