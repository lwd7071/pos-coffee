import jwt from 'jsonwebtoken';
import prisma from '../../config/prisma.js';
import { UnauthorizedError } from '../../errors/AppError.js';

const projectIdentity = user => ({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    roles: user.roles.map(userRole => userRole.role.name)
});

export const createAccessPolicy = ({
    verifyToken = token => jwt.verify(token, process.env.JWT_SECRET),
    findActiveUser = userId => prisma.user.findFirst({
        where: {
            id: userId,
            deletedAt: null
        },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    })
} = {}) => ({
    async authenticate(token) {
        if (!token) {
            throw new UnauthorizedError(
                'Authentication is required.',
                'UNAUTHORIZED'
            );
        }

        let decoded;
        try {
            decoded = verifyToken(token);
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                throw new UnauthorizedError(
                    'Access token has expired.',
                    'ACCESS_TOKEN_EXPIRED'
                );
            }
            throw new UnauthorizedError(
                'Access token is invalid.',
                'INVALID_ACCESS_TOKEN'
            );
        }

        const user = await findActiveUser(decoded.userId);
        if (!user) {
            throw new UnauthorizedError(
                'Account does not exist or has been deleted.',
                'ACCOUNT_NOT_FOUND'
            );
        }
        if (user.status !== 'ACTIVE') {
            throw new UnauthorizedError(
                'Account is inactive.',
                'ACCOUNT_INACTIVE'
            );
        }

        return projectIdentity(user);
    },

    hasAnyRole(identity, allowedRoles) {
        return Boolean(identity?.roles?.some(role => allowedRoles.includes(role)));
    },

    roomsFor(identity) {
        const rooms = [`user:${identity.id}`];
        if (this.hasAnyRole(identity, ['ADMIN', 'STAFF'])) {
            rooms.push('staff');
        }
        return rooms;
    }
});

const accessPolicy = createAccessPolicy();

export const getAccessPolicy = () => accessPolicy;
