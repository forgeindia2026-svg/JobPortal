const fs = require('fs');
const http = require('http');

http.get('http://localhost:5000/api/jobs', (res) => {
  let raw = '';
  res.on('data', chunk => raw += chunk);
  res.on('end', () => {
    try {
      const list = JSON.parse(raw);
      const grouped = {};
      list.forEach(j => {
        const c = j.companyName || 'Other';
        if (!grouped[c]) grouped[c] = [];
        grouped[c].push(j.title);
      });
      console.log(JSON.stringify(grouped, null, 2));
    } catch (e) {
      console.error(e);
    }
  });
}).on('error', console.error);
