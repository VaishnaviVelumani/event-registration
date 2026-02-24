const supabase = require('../utils/supabaseClient');
const { readJson, writeJson } = require('../utils/dataHandler');

const register = async (req, res) => {
    const { name, registerNumber, event: eventName } = req.body;

    if (!name || !registerNumber || !eventName) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        // 1. Try Supabase
        const { data: eventObj, error: eventError } = await supabase
            .from('events')
            .select('*')
            .eq('name', eventName)
            .single();

        if (eventError && eventError.message !== 'TypeError: fetch failed') {
            return res.status(500).json({ error: 'Database error' });
        }

        if (eventObj) {
            // ... (Rest of Supabase registration logic)
            if (eventObj.registered_count >= eventObj.capacity) {
                return res.status(400).json({ error: 'Event is fully booked' });
            }

            const { data: existing } = await supabase
                .from('registrations')
                .select('*')
                .eq('register_number', registerNumber)
                .eq('event', eventName)
                .single();

            if (existing) {
                return res.status(400).json({ error: 'Already registered for this event' });
            }

            const { data: newRegistration, error: insertError } = await supabase
                .from('registrations')
                .insert([{
                    name,
                    register_number: registerNumber,
                    event: eventName,
                    date: new Date()
                }])
                .select()
                .single();

            if (insertError) throw insertError;

            await supabase
                .from('events')
                .update({ registered_count: (eventObj.registered_count || 0) + 1 })
                .eq('name', eventName);

            return res.json({ message: 'Registration successful', registration: newRegistration });
        }

        // Fallback to local
        throw new Error('Supabase unavailable');

    } catch (error) {
        console.warn('Supabase Registration Error (falling back to local):', error.message);

        let events = readJson('events.json') || [];
        let eventObj = events.find(e => e.name === eventName);

        if (!eventObj) return res.status(404).json({ error: 'Event not found' });
        if ((eventObj.registeredCount || 0) >= eventObj.capacity) {
            return res.status(400).json({ error: 'Event is fully booked' });
        }

        let registrations = readJson('registrations.json') || [];
        if (registrations.find(r => r.registerNumber === registerNumber && r.event === eventName)) {
            return res.status(400).json({ error: 'Already registered for this event' });
        }

        const newRegistration = {
            id: Date.now(),
            name,
            registerNumber,
            event: eventName,
            date: new Date()
        };

        registrations.push(newRegistration);
        writeJson('registrations.json', registrations);

        // Update local event count
        eventObj.registeredCount = (eventObj.registeredCount || 0) + 1;
        writeJson('events.json', events);

        res.json({ message: 'Registration successful (Local Mode)', registration: newRegistration });
    }
};

const getEvents = async (req, res) => {
    try {
        const { data: events, error } = await supabase
            .from('events')
            .select('*')
            .order('id', { ascending: true });

        if (error) throw error;

        // Normalize keys for frontend (convert registered_count to registeredCount)
        const normalizedEvents = (events || []).map(event => ({
            ...event,
            registeredCount: event.registered_count !== undefined ? event.registered_count : event.registeredCount
        }));

        res.json(normalizedEvents);
    } catch (error) {
        console.warn('Supabase GetEvents Error (falling back to local):', error.message);
        const events = readJson('events.json') || [];
        res.json(events);
    }
};


const seedEvents = async () => {
    // Seeding logic for both Supabase and Local
    const initialEvents = [
        { name: "Tech Innovation Summit", date: "March 15, 2026", capacity: 50, registered_count: 0 },
        { name: "Annual Science Fair", date: "April 22, 2026", capacity: 30, registered_count: 0 },
        { name: "Cultural Fest 2026", date: "May 10, 2026", capacity: 100, registered_count: 0 }
    ];

    try {
        const { count } = await supabase.from('events').select('*', { count: 'exact', head: true });
        if (count === 0) {
            await supabase.from('events').insert(initialEvents);
            console.log('✅ Synchronized initial events to Supabase');
        }
    } catch (error) {
        console.warn('Supabase Seeding skipped:', error.message);
    }

    // Ensure local seed
    let lbEvents = readJson('events.json');
    if (!lbEvents || lbEvents.length === 0) {
        // Map to local format (registeredCount vs registered_count)
        const localFormat = initialEvents.map(e => ({
            id: Math.floor(Math.random() * 1000),
            name: e.name,
            date: e.date,
            capacity: e.capacity,
            registeredCount: 0
        }));
        writeJson('events.json', localFormat);
        console.log('✅ Initialized local data store');
    }
};

const getAllRegistrations = async (req, res) => {
    const adminPassword = req.headers['x-admin-password'];

    if (!adminPassword || adminPassword !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({ error: 'Unauthorized: Admin password required' });
    }

    try {
        const { data: registrations, error } = await supabase
            .from('registrations')
            .select('*')
            .order('date', { ascending: true });



        if (error) throw error;
        res.json(registrations || []);
    } catch (error) {
        console.warn('Supabase GetRegistrations Error (falling back to local):', error.message);
        const registrations = readJson('registrations.json') || [];
        res.json(registrations);
    }
};

module.exports = { register, getEvents, getAllRegistrations, seedEvents };


