const { getDB } = require("../config/db");

async function notifyUser({recipientId, actorId = null, type, title, message, metadata = null}, transporter) {
    try {
        if (!recipientId) return;

        if (actorId && recipientId.toString() === actorId.toString()) return;

        const recipient = await getDB().collection("users").findOne(
            {_id: recipientId},
            {projection: {email: true, "settings.notifications": true}}
        );
        if (!recipient) return;

        const settings = recipient.settings.notifications;

        if (settings.doNotDisturb || !settings.projectsAndTeams || settings.deliveryPreference === "muted") return;
        
        await getDB().collection("notifications").insertOne({
            userId: recipient._id,
            actorId,
            type,
            title,
            message,
            metadata,
            isRead: false,
            createdAt: new Date(),
        });

        if (settings.deliveryPreference === "in-app") {
            // TODO: Socket.io emit
        } else if (settings.deliveryPreference === "email") {
            const html = `
                <p>${message}</p>
                <p>To view and respond to this notification, open <a href="http://localhost:3000/notifications" target="_blank">your notifications</a>.</p>
            `;
            transporter
                .sendMail({
                    from: `"DevConnect" <${process.env.EMAIL_USER}>`,
                    to: recipient.email,
                    subject: title,
                    html,
                })
                .catch((err) => console.error("Email notification failed:", err));
        }
    } catch (e) {
        console.error("notifyUser failed:", e);
    }
}

async function notifyMany(recipientIds, payload, transporter) {
    const uniqueRecipients = [
        ...new Map(recipientIds.map(id => [id.toString(), id])).values(),
    ];

    await Promise.all(
        uniqueRecipients.map((recipientId) =>
            notifyUser({...payload, recipientId}, transporter)
        )
    );
}

module.exports = {notifyUser, notifyMany};