const socket = io();

// Elements
const $messageForm = document.querySelector('#message-form');
const $messageFormInput = $messageForm.querySelector('input');
const $messageFormButton = $messageForm.querySelector('button');
const $sendLocationButton = document.querySelector('#send-location');
const $messages = document.querySelector('#messages');
const $sidebar = document.querySelector('#sidebar');

// Templates
const messageTemplate = document.querySelector('#message-template');
const locationMessageTemplate = document.querySelector('#location-message-template');
const sidebarTemplate = document.querySelector('#sidebar-template');

// Options
const { username, room } = Qs.parse(location.search, { ignoreQueryPrefix: true });

function autoscroll() {
  // New message element
  const $newMessage = $messages.lastElementChild;

  // Height of the new message
  const newMessageStyles = getComputedStyle($newMessage);
  const newMessageMargin = parseInt(newMessageStyles.marginBottom)
  const newMessageHeight = $newMessage.offsetHeight + newMessageMargin;

  // Visible height
  const visibleHeight = $messages.offsetHeight;

  // Height of messages container
  const containerHeight = $messages.scrollHeight;

  // How far have I scrolled?
  const scrollOffset = $messages.scrollTop + visibleHeight;

  if (containerHeight - newMessageHeight <= scrollOffset) {
    $messages.scrollTop = $messages.scrollHeight;
  }
}

socket.on("message", (message) => {
  let $userTimeSpan = messageTemplate.content.querySelector('.message__meta');
  let $usernameSpan = messageTemplate.content.querySelector('.message__name');
  let $messageP = messageTemplate.content.querySelectorAll('p')[1];
  $userTimeSpan.textContent = `${moment(message.createdAt).format('h:mm a')}`;
  $usernameSpan.textContent = message.username;
  $messageP.textContent = `${message.text}`;
  $messages.insertAdjacentHTML('beforeend',messageTemplate.innerHTML);
  autoscroll();
});

socket.on("locationMessage",(locationMessage) => {
  let $locationTimeSpan = locationMessageTemplate.content.querySelector('.message__meta');
  let $locationUsernameSpan = locationMessageTemplate.content.querySelector('.message__name');
  let $locationP = locationMessageTemplate.content.querySelectorAll('p')[1];
  $locationTimeSpan.textContent = `${moment(locationMessage.createdAt).format('h:mm a')}`;
  $locationUsernameSpan.textContent = locationMessage.username;
  let $locationLink = document.createElement('a');
  $locationLink.setAttribute('href',locationMessage.url);
  $locationLink.setAttribute('target','_blank');
  $locationLink.textContent = "My current location";
  $locationP.appendChild($locationLink);
  $messages.insertAdjacentHTML('beforeend',locationMessageTemplate.innerHTML);
  $locationLink.textContent = "";
  autoscroll();
});

socket.on("roomData", ({ room, users }) => {
  let $usersList = sidebarTemplate.content.querySelector('.users');
  let $roomTitle = sidebarTemplate.content.querySelector('.room-title');
  $usersList.textContent = '';
  $roomTitle.textContent = room;
  users.forEach(user => {
    let $userItem = document.createElement('li');
    $userItem.textContent = user.username;
    $usersList.appendChild($userItem);
  });
  $sidebar.innerHTML = sidebarTemplate.innerHTML;
})

$messageForm.addEventListener('submit', (event) => {
  event.preventDefault();
  $messageFormButton.setAttribute('disabled','disabled');
  const message = event.target.elements.message.value;
  
  socket.emit('sendMessage',message, (error) => {
    $messageFormButton.removeAttribute('disabled');
    $messageFormInput.value = '';
    $messageFormInput.focus();
    if (error) {
      return console.log(error);
    }
    console.log('Message delivered');
  });
});

$sendLocationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    return alert('Geolocation is not supported by your browser.');
  }
  $sendLocationButton.setAttribute('disabled','disabled');
  navigator.geolocation.getCurrentPosition((position) => {
    socket.emit('sendLocation',{
      latitude: position.coords.latitude, 
      longitude: position.coords.longitude
    },() => {
      console.log('Location shared');
      $sendLocationButton.removeAttribute('disabled');
    });
  });
});

socket.emit('join', { username, room }, (error) => {
  if (error) {
    alert(error);
    location.href = '/';
  }
});