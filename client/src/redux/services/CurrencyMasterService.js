import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { CURRENCY_API } from "../../Api";

const BASE_URL = process.env.REACT_APP_SERVER_URL;

const currencyMasterApi = createApi({
  reducerPath: "currencyMaster",
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
  }),
  tagTypes: ["Currency"],
  endpoints: (builder) => ({
    getCurrency: builder.query({
      query: ({ params, searchParams } = {}) => {
        if (searchParams) {
          return {
            url: `${CURRENCY_API}/search/${searchParams}`,
            method: "GET",
            headers: {
              "Content-type": "application/json; charset=UTF-8",
            },
            params,
          };
        }
        return {
          url: CURRENCY_API,
          method: "GET",
          headers: {
            "Content-type": "application/json; charset=UTF-8",
          },
          params,
        };
      },
      providesTags: ["Currency"],
    }),
    getCurrencyById: builder.query({
      query: (id) => ({
        url: `${CURRENCY_API}/${id}`,
        method: "GET",
        headers: {
          "Content-type": "application/json; charset=UTF-8",
        },
      }),
      providesTags: ["Currency"],
    }),
    addCurrency: builder.mutation({
      query: (payload) => ({
        url: CURRENCY_API,
        method: "POST",
        body: payload,
        headers: {
          "Content-type": "application/json; charset=UTF-8",
        },
      }),
      invalidatesTags: ["Currency"],
    }),
    updateCurrency: builder.mutation({
      query: (payload) => {
        const { id, ...body } = payload;
        return {
          url: `${CURRENCY_API}/${id}`,
          method: "PUT",
          body,
        };
      },
      invalidatesTags: ["Currency"],
    }),
    deleteCurrency: builder.mutation({
      query: (id) => ({
        url: `${CURRENCY_API}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Currency"],
    }),
  }),
});

export const {
  useGetCurrencyQuery,
  useGetCurrencyByIdQuery,
  useAddCurrencyMutation,
  useUpdateCurrencyMutation,
  useDeleteCurrencyMutation,
} = currencyMasterApi;

export default currencyMasterApi;
