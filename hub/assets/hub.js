// Radio Hub: registers the site-wide offline cache and reloads once when a newer version takes over. No analytics.
(function(){
  'use strict';
  if(!('serviceWorker' in navigator) || !(location.protocol==='https:'||location.hostname==='localhost')) return;
  var hadController=!!navigator.serviceWorker.controller, reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){ if(hadController&&!reloaded){reloaded=true;location.reload();} });
  window.addEventListener('load',function(){navigator.serviceWorker.register('../sw.js').then(function(r){r.update();}).catch(function(){});});
})();
