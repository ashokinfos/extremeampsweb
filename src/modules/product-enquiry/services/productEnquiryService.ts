import ApiService from '@/shared/services/apiService';

export interface ICreateProductEnquiry {
  CustomerName: string;
  PhoneNumber: string;
  Email: string;
  ProductName: string;
  ProductDescription: string;
  Images: File[];
}

export const productEnquiryService = {
  create: (enquiry: ICreateProductEnquiry): Promise<{ Status: boolean; Message: string }> => {
    const formData = new FormData();
    formData.append('CustomerName', enquiry.CustomerName);
    formData.append('PhoneNumber', enquiry.PhoneNumber);
    formData.append('Email', enquiry.Email);
    formData.append('ProductName', enquiry.ProductName);
    formData.append('ProductDescription', enquiry.ProductDescription);
    enquiry.Images.forEach((image) => formData.append('Images', image));
    return ApiService.post('/productenquiry', formData);
  },
};
