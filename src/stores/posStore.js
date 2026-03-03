import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const PAYMENT_MULTIPLIERS = {
    cash: 1.0,
    transfer: 1.0,
    card: 1.0,
};

const createEmptyTicket = (ticketNumber) => ({
    id: `ticket-${Date.now()}-${ticketNumber}`,
    ticketNumber,
    items: [],
    status: 'open',
    clientName: '',
    paymentMethod: 'cash',
    cashReceived: 0,
});

const usePosStore = create(
    persist(
        (set, get) => ({
            tickets: [createEmptyTicket(1)],
            activeTicketIndex: 0,
            cashSessionId: null,
            paymentMultipliers: { ...PAYMENT_MULTIPLIERS },

            getActiveTicket: () => {
                const state = get();
                return state.tickets[state.activeTicketIndex] || null;
            },

            setPaymentMultiplier: (method, multiplier) => {
                set((state) => ({
                    paymentMultipliers: { ...state.paymentMultipliers, [method]: multiplier },
                }));
            },

            addItem: (product, quantity = 1) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    const ticket = { ...updatedTickets[state.activeTicketIndex] };
                    const existingIndex = ticket.items.findIndex((item) => item.productId === product.id);

                    if (existingIndex >= 0) {
                        const updatedItems = [...ticket.items];
                        updatedItems[existingIndex] = {
                            ...updatedItems[existingIndex],
                            quantity: updatedItems[existingIndex].quantity + quantity,
                            subtotal: (updatedItems[existingIndex].quantity + quantity) * Number(product.price),
                        };
                        ticket.items = updatedItems;
                    } else {
                        ticket.items = [
                            ...ticket.items,
                            {
                                productId: product.id,
                                productName: product.name,
                                unitPrice: Number(product.price),
                                quantity,
                                subtotal: quantity * Number(product.price),
                                isFractional: product.is_fractional,
                            },
                        ];
                    }
                    updatedTickets[state.activeTicketIndex] = ticket;
                    return { tickets: updatedTickets };
                });
            },

            updateItemQuantity: (productId, quantity) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    const ticket = { ...updatedTickets[state.activeTicketIndex] };
                    if (quantity <= 0) {
                        ticket.items = ticket.items.filter((item) => item.productId !== productId);
                    } else {
                        ticket.items = ticket.items.map((item) =>
                            item.productId === productId
                                ? { ...item, quantity, subtotal: quantity * item.unitPrice }
                                : item
                        );
                    }
                    updatedTickets[state.activeTicketIndex] = ticket;
                    return { tickets: updatedTickets };
                });
            },

            removeItem: (productId) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    const ticket = { ...updatedTickets[state.activeTicketIndex] };
                    ticket.items = ticket.items.filter((item) => item.productId !== productId);
                    updatedTickets[state.activeTicketIndex] = ticket;
                    return { tickets: updatedTickets };
                });
            },

            getSubtotal: () => {
                const ticket = get().getActiveTicket();
                if (!ticket) return 0;
                return ticket.items.reduce((sum, item) => sum + item.subtotal, 0);
            },

            getTotal: () => {
                const subtotal = get().getSubtotal();
                const ticket = get().getActiveTicket();
                if (!ticket) return 0;
                const multiplier = get().paymentMultipliers[ticket.paymentMethod] || 1;
                return subtotal * multiplier;
            },

            getChange: () => {
                const ticket = get().getActiveTicket();
                if (!ticket || ticket.paymentMethod !== 'cash') return 0;
                return Math.max(0, ticket.cashReceived - get().getTotal());
            },

            setPaymentMethod: (method) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = {
                        ...updatedTickets[state.activeTicketIndex],
                        paymentMethod: method,
                    };
                    return { tickets: updatedTickets };
                });
            },

            setCashReceived: (amount) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = {
                        ...updatedTickets[state.activeTicketIndex],
                        cashReceived: amount,
                    };
                    return { tickets: updatedTickets };
                });
            },

            setClientName: (name) => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = {
                        ...updatedTickets[state.activeTicketIndex],
                        clientName: name,
                    };
                    return { tickets: updatedTickets };
                });
            },

            newTicket: () => {
                set((state) => {
                    const maxNumber = Math.max(...state.tickets.map((t) => t.ticketNumber), 0);
                    const newTk = createEmptyTicket(maxNumber + 1);
                    return {
                        tickets: [...state.tickets, newTk],
                        activeTicketIndex: state.tickets.length,
                    };
                });
            },

            switchTicket: (index) => set({ activeTicketIndex: index }),

            suspendTicket: () => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = {
                        ...updatedTickets[state.activeTicketIndex],
                        status: 'suspended',
                    };
                    return { tickets: updatedTickets };
                });
            },

            markTicketPaid: () => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = {
                        ...updatedTickets[state.activeTicketIndex],
                        status: 'paid',
                    };
                    return { tickets: updatedTickets };
                });
            },

            removeTicket: (index) => {
                set((state) => {
                    if (state.tickets.length <= 1) {
                        return { tickets: [createEmptyTicket(1)], activeTicketIndex: 0 };
                    }
                    const updatedTickets = state.tickets.filter((_, i) => i !== index);
                    const newActiveIndex = Math.min(state.activeTicketIndex, updatedTickets.length - 1);
                    return { tickets: updatedTickets, activeTicketIndex: newActiveIndex };
                });
            },

            setCashSessionId: (id) => set({ cashSessionId: id }),

            clearCurrentTicket: () => {
                set((state) => {
                    const updatedTickets = [...state.tickets];
                    updatedTickets[state.activeTicketIndex] = createEmptyTicket(
                        updatedTickets[state.activeTicketIndex].ticketNumber
                    );
                    return { tickets: updatedTickets };
                });
            },
        }),
        {
            name: 'pos-tickets-storage',
            partialize: (state) => ({
                tickets: state.tickets,
                activeTicketIndex: state.activeTicketIndex,
                cashSessionId: state.cashSessionId,
                paymentMultipliers: state.paymentMultipliers,
            }),
        }
    )
);

export default usePosStore;
