import { Routes } from '@angular/router';
import { Login } from './features/login/login';
import { Register } from './features/register/register';
import { Home } from './features/home/home';
import { ConfirmEmail } from './features/confirm-email/confirm-email';
import { MovieDetail } from './features/movie-detail/movie-detail';
import { MovieLayout } from './features/movie-layout/movie-layout';
import { ListCateAdmin } from './features/admin/category/list-cate-admin/list-cate-admin';
import { CateItemAdmin } from './features/admin/category/cate-item-admin/cate-item-admin';
import { ListMoviesAdmin } from './features/admin/movies/list-movies-admin/list-movies-admin';
import { MovieItemAdmin } from './features/admin/movies/movie-item-admin/movie-item-admin';
import { ListOrdersAdmin } from './features/admin/order/list-orders-admin/list-orders-admin';
import { OrderItemAdmin } from './features/admin/order/order-item-admin/order-item-admin';
import { ListShowingAdmin } from './features/admin/showing/list-showing-admin/list-showing-admin';
import { ShowingItemAdmin } from './features/admin/showing/showing-item-admin/showing-item-admin';
import { ListTheaterAdmin } from './features/admin/theater/list-theater-admin/list-theater-admin';
import { TheaterItemAdmin } from './features/admin/theater/theater-item-admin/theater-item-admin';
import { ListSeatTypeAdmin } from './features/admin/seat-type/list-seat-type-admin/list-seat-type-admin';
import { SeatTypeItemAdmin } from './features/admin/seat-type/seat-type-item-admin/seat-type-item-admin';

export const routes: Routes = [
    {
        path: '',
        component: Home
    },
    {
        path: 'login',
        component: Login
    },
    {
        path: 'register',
        component: Register
    },
    {
        path: 'confirm-email',
        component: ConfirmEmail
    },
    {
        path: 'movies/:id',
        component: MovieDetail
    },
    {
        path: 'booking/:id',
        component: MovieLayout
    },
    {
        path: 'admin/categories',
        component: ListCateAdmin
    },
    {
        path: 'admin/categories/:id',
        component: CateItemAdmin
    },
    {
        path: 'admin/theaters',
        component: ListTheaterAdmin
    },
    {
        path: 'admin/theaters/:id',
        component: TheaterItemAdmin
    },
    {
        path: 'admin/movies',
        component: ListMoviesAdmin
    },
    {
        path: 'admin/movies/:id',
        component: MovieItemAdmin
    },
    {
        path: 'admin/orders',
        component: ListOrdersAdmin
    },
    {
        path: 'admin/orders/:id',
        component: OrderItemAdmin
    },
    {
        path: 'admin/showings',
        component: ListShowingAdmin
    },
    {
        path: 'admin/showings/:id',
        component: ShowingItemAdmin
    },
    {
        path: 'admin/seat-types',
        component: ListSeatTypeAdmin
    },
    {
        path: 'admin/seat-types/:id',
        component: SeatTypeItemAdmin
    }
];
