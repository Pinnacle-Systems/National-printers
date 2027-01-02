import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { ENQUIRY_API } from "../../Api";

const BASE_URL = process.env.REACT_APP_SERVER_URL;

const EnquiryApi = createApi({
  reducerPath: "enquiry",
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
  }),
  tagTypes: ["enquiry"],
  endpoints: (builder) => ({
    getEnquiry: builder.query({
      query: ({ params, searchParams }) => {
        if (searchParams) {
          return {
            url: ENQUIRY_API + "/search/" + searchParams,
            method: "GET",
            headers: {
              "Content-type": "application/json; charset=UTF-8",
            },
            params,
          };
        }
        return {
          url: ENQUIRY_API,
          method: "GET",
          headers: {
            "Content-type": "application/json; charset=UTF-8",
          },
          params,
        };
      },
      providesTags: ["enquiry"],
    }),
    getEnquiryById: builder.query({
      query: (id) => {
        return {
          url: `${ENQUIRY_API}/${id}`,
          method: "GET",
          headers: {
            "Content-type": "application/json; charset=UTF-8",
          },
        };
      },
      providesTags: ["enquiry"],
    }),
    getOrderEnquiryList: builder.query({
      query: ({ params }) => {
        return {
          url: ENQUIRY_API + "/getOrderEnquiryList",
          method: "GET",
          headers: {
            "Content-type": "application/json; charset=UTF-8",
          },
          params,
        };
      },
      providesTags: ["enquiry"],
    }),
    addEnquiry: builder.mutation({
      query: (payload) => ({
        url: ENQUIRY_API,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["enquiry"],
    }),
    updateEnquiry: builder.mutation({
      query: ({ id, body }) => {
        return {
          url: `${ENQUIRY_API}/${id}`,
          method: "PUT",
          body,
        };
      },
      invalidatesTags: ["enquiry"],
    }),
    deleteEnquiry: builder.mutation({
      query: (id) => ({
        url: `${ENQUIRY_API}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["enquiry"],
    }),
    importEnquiries: builder.mutation({
      query: (payload) => ({
        url: `${ENQUIRY_API}/import`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["enquiry"],
    }),
    sendLayoutApproval: builder.mutation({
      query: ({ id, userId }) => ({
        url: `${ENQUIRY_API}/sendLayout/${id}`,
        method: "PUT",
        body: { userId },
      }),
      invalidatesTags: ["enquiry"],
    }),
    sendBackEnquiryItem: builder.mutation({
      query: ({ id, userId, remarks }) => ({
        url: `${ENQUIRY_API}/sendBack/${id}`,
        method: "PUT",
        body: { userId, remarks },
      }),
      invalidatesTags: ["enquiry"],
    }),
    revertEnquiryItemToPending: builder.mutation({
      query: ({ id, userId, remarks }) => ({
        url: `${ENQUIRY_API}/revertToPending/${id}`,
        method: "PUT",
        body: { userId, remarks },
      }),
      invalidatesTags: ["enquiry"],
    }),
    getEnquiryDashboardSummary: builder.query({
      query: ({ params } = {}) => ({
        url: `${ENQUIRY_API}/dashboardSummary`,
        method: "GET",
        headers: {
          "Content-type": "application/json; charset=UTF-8",
        },
        params,
      }),
      providesTags: ["enquiry"],
    }),
    getEnquiryDashboardDetails: builder.query({
      query: ({ params } = {}) => ({
        url: `${ENQUIRY_API}/dashboardDetails`,
        method: "GET",
        headers: {
          "Content-type": "application/json; charset=UTF-8",
        },
        params,
      }),
      providesTags: ["enquiry"],
    }),
  }),
});

export const {
  useGetEnquiryQuery,
  useGetEnquiryByIdQuery,
  useGetOrderEnquiryListQuery,
  useLazyGetEnquiryByIdQuery,
  useAddEnquiryMutation,
  useUpdateEnquiryMutation,
  useDeleteEnquiryMutation,
  useImportEnquiriesMutation,
  useSendLayoutApprovalMutation,
  useSendBackEnquiryItemMutation,
  useRevertEnquiryItemToPendingMutation,
  useGetEnquiryDashboardSummaryQuery,
  useGetEnquiryDashboardDetailsQuery,
} = EnquiryApi;

export default EnquiryApi;
