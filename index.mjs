import { createClient } from '@supabase/supabase-js';
import { PinpointSMSVoiceV2Client, SendTextMessageCommand } from '@aws-sdk/client-pinpoint-sms-voice-v2';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const pinpoint = new PinpointSMSVoiceV2Client({});

export const handler = async (event) => {
    try {
        const { message, zone } = JSON.parse(event.body || '{}');
        if (!message) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Message required' }) };
        }

        let query = supabase.from('users').select('num_tel');
        if (zone) query = query.eq('zone', zone);

        const { data: users, error } = await query;
        if (error) throw error;

        if (!users || users.length === 0) {
            return { statusCode: 404, body: JSON.stringify({ error: 'Aucun users trouvé' }) };
        }

        const sendPromises = users.map((user) => {
            // Ajouter le code pays si pas déjà présent
            let phoneNumber = user.num_tel;
            if (!phoneNumber.startsWith('+')) {
                phoneNumber = '+223' + phoneNumber;
            }

            const params = {
                DestinationPhoneNumber: phoneNumber,
                OriginationIdentity: process.env.ORIGINATION_IDENTITY,
                MessageBody: message,
                MessageType: 'TRANSACTIONAL',
            };
            const command = new SendTextMessageCommand(params);
            return pinpoint.send(command);
        });

        await Promise.all(sendPromises);

        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                sent: users.length,
            }),
        };
    } catch (err) {
        console.error('Error:', err);
        return {
            statusCode: 500,
            body: JSON.stringify({ success: false, error: err.message }),
        };
    }
};
