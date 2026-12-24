// _fix_all_part2.js — fix bbpt5-bbpt11 passage OCR issues
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

function fix(id, field, from, to) {
  const q = findQ(id);
  if (!q) { console.log('NOT FOUND: ' + id); return; }
  if (!q[field].includes(from)) { console.log('NO MATCH ' + id + ' [' + field + ']: ' + JSON.stringify(from.slice(0,40))); return; }
  q[field] = q[field].replace(from, to);
  console.log('FIXED ' + id + ' [' + field + ']');
  fixed++;
}

// bbpt5_RW_16: "Nevada. by businessman" -> "Nevada, created by businessman"
fix('bbpt5_RW_16', 'passage', 'nineteenth-century Nevada. by businessman', 'nineteenth-century Nevada, created by businessman');

// bbpt5_RW_17: "__—the daily" -> "____ the daily"
fix('bbpt5_RW_17', 'passage', '__—the daily', '____ the daily');

// bbpt5_RW_26: "has = al taken" -> "has taken"
fix('bbpt5_RW_26', 'passage', 'has = al taken', 'has taken');

// bbpt6_RW_13: heavy OCR damage - reconstruct
const q613 = findQ('bbpt6_RW_13');
if (q613) {
  q613.passage = `[See table: Concentration Increases as Climate Models Predict — shows % change in water entering aquifers and % change in surface water used for irrigation, for two baseline precipitation scenarios]\n\nPrecipitation is currently somewhat concentrated in some areas and evenly distributed in others. Some climate models for the western United States predict that while total precipitation may remain unchanged, precipitation may become concentrated into fewer but more intense rain and snow events. University of Texas climate scientist Geeta Persad and her colleagues simulated how the amount of water entering aquifers and the amount being used for irrigation purposes would change if this were to occur. Persad and her colleagues found that concentration of precipitation into fewer events would result in a greater number of dry days, triggering more irrigation, but that this change in output is highly sensitive to the baseline concentration of precipitation that currently exists in an area.`;
  console.log('FIXED bbpt6_RW_13 [passage]: reconstructed');
  fixed++;
}

// bbpt6_RW_14: "Ina 2013 study" -> "In a 2013 study"
fix('bbpt6_RW_14', 'passage', 'Ina 2013 study', 'In a 2013 study');

// bbpt6_RW_15: "Culinaire,___" -> "Culinaire, ____"
fix('bbpt6_RW_15', 'passage', 'Culinaire,___', 'Culinaire, ____');

// bbpt6_RW_17: "portrait __" -> "portrait painter ____" (blank is the fill-in; "painter" is missing)
fix('bbpt6_RW_17', 'passage', 'little-known French portrait __', 'little-known French portrait painter ____');

// bbpt6_RW_18: "items they___" -> "items they ____"
fix('bbpt6_RW_18', 'passage', 'items they___', 'items they ____');

// bbpt6_RW_19: heavy OCR - reconstruct
const q619 = findQ('bbpt6_RW_19');
if (q619) {
  q619.passage = `American abstract artist Richard Serra, who designs his installations to make passersby keenly aware of how one's movements are affected by the physical features of one's environment, assembles large-scale steel plates into sculptures that dominate the outdoor spaces they occupy.`;
  console.log('FIXED bbpt6_RW_19 [passage]: reconstructed');
  fixed++;
}

// bbpt6_RW_20: "actually__" -> "actually ____"
fix('bbpt6_RW_20', 'passage', 'actually__', 'actually ____');

// bbpt6_RW_21: "behind the ___" -> "behind the ____"
fix('bbpt6_RW_21', 'passage', 'behind the ___', 'behind the ____');

// bbpt6_RW_26: "has eal the" -> "has taken the"; "dipping them ina solution" -> "dipping them in a solution"
fix('bbpt6_RW_26', 'passage', 'has eal the following', 'has taken the following');
fix('bbpt6_RW_26', 'passage', 'dipping them ina solution', 'dipping them in a solution');

// bbpt6_RW_27: "has eal taken" -> "has taken"
fix('bbpt6_RW_27', 'passage', 'has eal taken', 'has taken');

// bbpt6_RW_8: "Lone = Elizabeth" -> "Elizabeth"
fix('bbpt6_RW_8', 'passage', 'Lone = Elizabeth', 'Elizabeth');

// bbpt7_RW_7: passage is fine (literary text)
// bbpt7_RW_9: "Almost all works of fiction contain including the time" -> "Almost all works of fiction contain references to the time"; "events ina story" -> "events in a story"
fix('bbpt7_RW_9', 'passage', 'Almost all works of fiction contain including the time of day when events ina story', 'Almost all works of fiction contain references to the time of day when events in a story');

// bbpt7_RW_27: "taken m7] the" -> "taken the"
fix('bbpt7_RW_27', 'passage', 'taken m7] the', 'taken the');

// bbpt8_RW_7: heavy OCR - reconstruct
const q87 = findQ('bbpt8_RW_7');
if (q87) {
  q87.passage = `The following text is adapted from Lewis Carroll's 1889 satirical novel Sylvie and Bruno. A crowd has gathered outside a room belonging to the Warden, an official who reports to the Lord Chancellor.\n\nOne man, who was more excited than the rest, flung his hat into the air, and shouted (as well as I could make out) "Who roars for the Sub-Warden?" Everybody roared, but whether it was for the Sub-Warden, or not, did not clearly appear: some were shouting "Bread!" and some "Taxes!", but no one seemed to know what it was they really wanted. All this I saw from the open window of the Warden's saloon, looking across the shoulder of the Lord Chancellor. "What can it all mean?" he kept repeating to himself. "I never heard such shouting before—and at this time of the morning, too! And with such unanimity!"`;
  console.log('FIXED bbpt8_RW_7 [passage]: reconstructed');
  fixed++;
}

// bbpt8_RW_10: question text has choice bleed - strip it
fix('bbpt8_RW_10', 'text', ' @ At some sites in the study, eelgrass meadows are found near otter populations that are small and have only recently been reintroduced. At several sites not included in the study, there are large, well-established sea otter populations but no eelgrass meadows. • At several sites not included in the study, eelgrass meadows\' health correlates negatively with the length of residence and size of otter populations.', '');

// bbpt8_RW_12: heavy OCR table - reconstruct
const q812 = findQ('bbpt8_RW_12');
if (q812) {
  q812.passage = `Depths at Which Four Deep-Sea Fish Species Live\n\n| Species | Depth below the surface |\n|---|---|\n| Footballfish | 200–1,000 meters |\n| Southern stoplight loosejaw | 500–2,000 meters |\n| Black seadevil | 250–2,000 meters |\n| Bollons' rattail | 300–800 meters |\n\nSome oceanic fish species live very deep underwater. Researchers collected data about the depths at which these species live.`;
  console.log('FIXED bbpt8_RW_12 [passage]: reconstructed table');
  fixed++;
}

// bbpt8_RW_27: "has taken = al the" -> "has taken the"
fix('bbpt8_RW_27', 'passage', 'has taken = al the', 'has taken the');

// bbpt9_RW_6: heavy OCR - reconstruct
const q96 = findQ('bbpt9_RW_6');
if (q96) {
  q96.passage = `Text 1\nEcologists have long wondered how thousands of microscopic phytoplankton species can live together near ocean surfaces competing for the same resources. According to conventional wisdom, one species should emerge after outcompeting the rest. So why do so many species remain? Ecologists' many efforts to explain this phenomenon still haven't uncovered a satisfactory explanation.\n\nText 2\nEcologist Michael Behrenfeld and colleagues have connected phytoplankton's diversity to their microscopic size. Because these organisms are so tiny, they are spaced relatively far apart from each other in ocean water and, moreover, experience that water as a relatively dense substance. This in turn makes it hard for them to move around and interact with one another. Therefore, says Behrenfeld's team, direct competition among phytoplankton probably happens much less than previously thought.`;
  console.log('FIXED bbpt9_RW_6 [passage]: reconstructed');
  fixed++;
}

// bbpt9_RW_7: heavy OCR - reconstruct
const q97 = findQ('bbpt9_RW_7');
if (q97) {
  q97.passage = `For many years, the only existing fossil evidence of mixopterid eurypterids—an extinct family of large aquatic arthropods known as sea scorpions and related to modern arachnids and horseshoe crabs—came from four species living on the paleocontinent of Laurussia. In a discovery that expands our understanding of the geographical distribution of mixopterids, paleontologist Bo Wang and others have identified fossilized remains of a new mixopterid species, Terropterus xiushanensis, that lived over 400 million years ago on the paleocontinent of Gondwana.`;
  console.log('FIXED bbpt9_RW_7 [passage]: reconstructed');
  fixed++;
}

// bbpt9_RW_8: "Poetry in Classical Nahuatl, the Fl language" -> "Poetry in Classical Nahuatl, the language"
fix('bbpt9_RW_8', 'passage', 'the Fl language', 'the language');

// bbpt9_RW_25: "e• Achemical" -> "• A chemical"
fix('bbpt9_RW_25', 'passage', 'e• Achemical', '• A chemical');

// bbpt10_RW_10: heavy OCR - reconstruct
const q1010 = findQ('bbpt10_RW_10');
if (q1010) {
  q1010.passage = `[See table: Average Number and Duration of Torpor Bouts and Arousal Episodes for Alaska Marmots and Arctic Ground Squirrels]\n\nWhen hibernating, Alaska marmots and Arctic ground squirrels enter a state called torpor, which minimizes the energy their bodies need to function. Periodically, a hibernating animal will temporarily come out of torpor (called an arousal episode) and its metabolic rate will rise, burning more of the precious energy reserves the animal needs to survive the winter. Alaska marmots hibernate in groups and therefore burn less energy keeping warm during these arousal episodes than they would if they were alone. A researcher hypothesized that because Arctic ground squirrels hibernate alone, they would likely exhibit longer torpor bouts and shorter arousal episodes than Alaska marmots.`;
  console.log('FIXED bbpt10_RW_10 [passage]: reconstructed');
  fixed++;
}

// bbpt10_RW_27: "has = the following" -> "has taken the following"
fix('bbpt10_RW_27', 'passage', 'has = the following', 'has taken the following');

// bbpt11_RW_2: "to___—" -> "to ____"
fix('bbpt11_RW_2', 'passage', 'attempted to___—', 'attempted to ____');

// bbpt11_RW_4: "participationis__" -> "participation is ____"
fix('bbpt11_RW_4', 'passage', 'participationis__', 'participation is ____');

// bbpt11_RW_13: "suggesting that_—" -> "suggesting that ____"
fix('bbpt11_RW_13', 'passage', 'suggesting that_—', 'suggesting that ____');

// bbpt11_RW_16: "and 0) driven" -> "and driven"
fix('bbpt11_RW_16', 'passage', 'and 0) driven', 'and driven');

// bbpt11_RW_18: "transcendentalist 0) Henry" -> "transcendentalist Henry"
fix('bbpt11_RW_18', 'passage', 'transcendentalist 0) Henry', 'transcendentalist Henry');

// bbpt11_RW_19: "monitor reactions between oxygen and existing iron nanoparticles at a near-atomic level of detail. Fortunately, chemistry ___" -> fix "chemistry ___" -> "chemistry ____"
fix('bbpt11_RW_19', 'passage', 'chemistry ___', 'chemistry ____');

// bbpt11_RW_20: "their design 0) airflow" -> "their design prioritizing airflow"
fix('bbpt11_RW_20', 'passage', 'their design 0) airflow', 'their design ____');

// bbpt11_RW_21: heavy OCR - reconstruct
const q1121 = findQ('bbpt11_RW_21');
if (q1121) {
  q1121.passage = `Topographic maps show the elevation of landforms above sea level. Bathymetric maps show the elevation of landforms below the sea, providing valuable information to marine geophysicists like Claudia Flores, who studies seismic data from the northeastern Caribbean.`;
  q1121.text = 'Which choice completes the text with the most logical transition?';
  console.log('FIXED bbpt11_RW_21 [passage+text]: reconstructed');
  fixed++;
}

// bbpt11_RW_22: heavy OCR - reconstruct
const q1122 = findQ('bbpt11_RW_22');
if (q1122) {
  q1122.passage = `In astrophysics, a ring of debris orbiting a larger object within the object's Roche limit is expected to persist as a ring, whereas a ring of debris orbiting outside this limit would likely accrete into a satellite (e.g., a moon). Bruno Morgado and colleagues, ____, detected a dense ring of material orbiting the trans-Neptunian object Quaoar at a distance of 2,500 miles, well outside the calculated Roche limit of 1,100 miles, that has remained intact.`;
  q1122.text = 'Which choice completes the text with the most logical transition?';
  console.log('FIXED bbpt11_RW_22 [passage+text]: reconstructed');
  fixed++;
}

// bbpt11_RW_23: heavy OCR - reconstruct
const q1123 = findQ('bbpt11_RW_23');
if (q1123) {
  q1123.passage = `Many historical accounts of the 1930s focus on the widespread movement of people from dust bowl-ravaged Great Plains states to faraway California. However, a 2016 study of 1940 census data complicates this popular narrative; ____ researchers determined, migrants in states hardest hit by prolonged droughts and dust storms—Colorado, Kansas, Oklahoma, and Texas—merely relocated within the region.`;
  q1123.text = 'Which choice completes the text with the most logical transition?';
  console.log('FIXED bbpt11_RW_23 [passage+text]: reconstructed');
  fixed++;
}

// bbpt11_RW_24: "e 1938:" -> "• 1938:"
fix('bbpt11_RW_24', 'passage', 'industry. e 1938:', 'industry.\n• 1938:');

// bbpt11_RW_25: ". • The meter" -> "• The meter"; "pattern of t accents" -> "pattern of accents"
fix('bbpt11_RW_25', 'passage', '. • The meter', '• The meter');
fix('bbpt11_RW_25', 'passage', 'pattern of t accents', 'pattern of accents');

// bbpt11_RW_26: "on ) September" -> "on September"
fix('bbpt11_RW_26', 'passage', 'on ) September', 'on September');

// bbpt11_RW_27: "at least partly \" composed" -> "at least partly composed"; "e 1983:" -> "• 1983:"
fix('bbpt11_RW_27', 'passage', 'at least partly " composed', 'at least partly composed');
fix('bbpt11_RW_27', 'passage', 'necessary tasks. e 1983:', 'necessary tasks.\n• 1983:');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nPart 2 fixes:', fixed);
