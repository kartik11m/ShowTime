self.addEventListener('push',event=>{
  const {tag}=event.data.json()
  event.waitUntil(self.registration.showNotification('ShowTime · Snacks ready!',{
    body:'Your order is ready at the popcorn counter.',tag
  }))
})
self.addEventListener('notificationclick',event=>{
  event.notification.close()
  const url='/snacks?orders=1'
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
    const tab=windows[0]
    if(!tab) return self.clients.openWindow(url)
    await tab.navigate(url)
    return tab.focus()
  }))
})
