const supabase = require('../utils/supabaseClient');
const { readJson, writeJson } = require('../utils/dataHandler');

const login = async (req, res) => {
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({ error: 'Name and email required' });
    }

    try {
        // Try Supabase first
        let { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();

        if (error && error.code !== 'PGRST116' && error.message !== 'TypeError: fetch failed') {
            throw error;
        }

        if (!user && (!error || error.code === 'PGRST116')) {
            const { data: newUser, error: insertError } = await supabase
                .from('users')
                .insert([{ name, email, joined: new Date() }])
                .select()
                .single();

            if (insertError) throw insertError;
            user = newUser;
        }

        if (user) {
            return res.json({ message: 'Login successful', user });
        }

        // Fallback to local JSON if Supabase failed with fetch error
        throw new Error('Supabase unavailable');

    } catch (error) {
        console.warn('Supabase Auth Error (falling back to local):', error.message);

        // Local Fallback logic
        let users = readJson('users.json') || [];
        let user = users.find(u => u.email === email);

        if (!user) {
            user = { id: Date.now(), name, email, joined: new Date() };
            users.push(user);
            writeJson('users.json', users);
        }

        res.json({ message: 'Login successful (Local Mode)', user });
    }
};

module.exports = { login };

