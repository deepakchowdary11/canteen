const fs = require('fs');
const path = require('path');

const filePath = path.join('c:', 'Users', 'admin', 'Downloads', 'practise', 'practise', 'frontend', 'style.css');
let content = fs.readFileSync(filePath, 'utf8');

const replacements = [
    // Maroon to Slate Blue
    { from: /#800000/g, to: '#2C3E50' },
    { from: /rgba\(128,\s*0,\s*0,/g, to: 'rgba(44, 62, 80,' },

    // Bright Gold to Muted Champagne Gold
    { from: /#d4af37/g, to: '#BFA15F' },
    { from: /rgba\(212,\s*175,\s*55,/g, to: 'rgba(191, 161, 95,' },

    // Dark Theme / Other colors
    { from: /#1a0f0f/g, to: '#1A1D24' },
    { from: /#2a1818/g, to: '#232732' },
    { from: /#fdfbf7/g, to: '#F8F9FA' },
    { from: /#2d1313/g, to: '#2C3E50' },
    { from: /#5c3a3a/g, to: '#5D6D7E' },
    { from: /#e8dcc4/g, to: '#E5E8E8' },
    { from: /#c2ac80/g, to: '#B2BABB' },
    { from: /#4a2c2c/g, to: '#34495E' },
    { from: /#4a0404/g, to: '#1A252F' }
];

replacements.forEach(({ from, to }) => {
    content = content.replace(from, to);
});

fs.writeFileSync(filePath, content, 'utf8');
console.log('Colors replaced successfully!');
