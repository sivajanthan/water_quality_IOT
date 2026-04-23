const mqtt = require('mqtt');

const client = mqtt.connect('mqtt://35.156.59.252');

client.on('connect', () => {
    console.log('Connected to MQTT broker');
    client.subscribe('waterquality/sensors', (err) => {
        if (!err) {
            console.log('Subscribed to waterquality/sensors');
        }
    });
});

client.on('message', (topic, message) => {
    console.log(`Received message on ${topic}: ${message.toString()}`);
});

// timeout after 15 seconds
setTimeout(() => {
    console.log('Exiting...');
    client.end();
    process.exit(0);
}, 45000);
