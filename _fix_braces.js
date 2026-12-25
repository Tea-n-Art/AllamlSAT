// _fix_braces.js
const fs = require('fs');
const raw = fs.readFileSync('public/index.html', 'utf8');
const lines = raw.split('\n');

// Find and fix lines 1082-1093 (the cached explanation block)
// Current (broken):
//   if (q.explanation) {
//     if (isMobile) {
//       var oc = ...
//       if (oc) { oc.innerHTML = ...; }
//     }
//     } else if (w && !w.closed) {   <-- stray } before else if
//       ...
//     }
//     // Cached explanation served
//     return;
//   }
//
// Should be:
//   if (q.explanation) {
//     if (isMobile) {
//       var oc = ...
//       if (oc) { oc.innerHTML = ...; }
//     } else if (w && !w.closed) {
//       ...
//     }
//     return;
//   }

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].replace(/\r$/, '');

  // Fix the stray "    }" before "} else if (w && !w.closed) {"
  // Line 1086 is "    }" (closing the isMobile if)
  // Line 1087 is "    } else if (w && !w.closed) {" (wrong — has extra })
  if (line.trim() === '} else if (w && !w.closed) {' && i > 0) {
    const prev = lines[i-1].replace(/\r$/, '');
    if (prev.trim() === '}') {
      // Remove the stray } on the previous line and fix this line
      lines[i-1] = lines[i-1].replace(/^\s*\}\s*$/, '');
      lines[i] = lines[i].replace('} else if', '} else if');
      // Actually the prev line closing the isMobile block is correct,
      // we just need to merge it: "    } else if (w && !w.closed) {"
      const indent = lines[i].match(/^(\s*)/)[1];
      lines[i-1] = ''; // remove the standalone }
      lines[i] = indent + '} else if (w && !w.closed) {';
      console.log('FIXED brace structure at line ' + (i+1));
      break;
    }
  }
}

// Also remove the "// Cached explanation served" comment line (redundant)
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('// Cached explanation served')) {
    lines[i] = '';
  }
}

fs.writeFileSync('public/index.html', lines.join('\n'));
console.log('Done');
