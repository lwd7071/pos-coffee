const orderDto = order => ({
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    customerId: order.customerId
});

const tableDto = table => ({
    id: table.id,
    status: table.status
});

const stockDto = ingredient => ({
    id: ingredient.id,
    name: ingredient.name,
    currentStock: ingredient.currentStock,
    minStock: ingredient.minStock,
    unit: ingredient.unit
});

const targetOrderAudience = (io, customerId) => {
    let audience = io.to('staff');
    if (customerId) {
        audience = audience.to(`user:${customerId}`);
    }
    return audience;
};

export const createRealtimeDelivery = ({ io }) => ({
    orderCreated(order) {
        targetOrderAudience(io, order.customerId)
            .emit('order:new', orderDto(order));
    },

    orderStatusUpdated(order) {
        targetOrderAudience(io, order.customerId)
            .emit('order:statusUpdated', orderDto(order));
    },

    tableStatusUpdated(table) {
        io.to('staff').emit('table:statusUpdated', tableDto(table));
    },

    stockLow(ingredients) {
        io.to('staff').emit('stock:lowAlert', ingredients.map(stockDto));
    }
});
