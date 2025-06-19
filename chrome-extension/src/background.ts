console.log('Popup script loaded');

function openLoginTab() {
  chrome.tabs.create({ url: 'http://localhost:3000/timer/list' });
}

openLoginTab();
