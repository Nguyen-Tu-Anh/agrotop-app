"use client";
import Link from "next/link";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/services/service";

const RegisterPrimary = () => {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    if (form.get('password') !== form.get('confirmpassword')) {
      setError('Mật khẩu xác nhận chưa khớp.'); return;
    }
    setLoading(true);
    try {
      await post('/users/register', { userName: form.get('userName'), password: form.get('password') });
      router.push('/login');
    } catch (error) {
      setError(error.response?.data?.error || 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally { setLoading(false); }
  };
  return (
    <div className="ltn__login-area pb-110">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="section-title-area text-center">
              <h1 className="section-title">
                Đăng ký tài khoản
              </h1>
              <p>
                Tạo tài khoản Agrotop với tên đăng nhập và mật khẩu.
              </p>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-6 offset-lg-3">
            <div className="account-login-inner">
              <form onSubmit={handleSubmit} className="ltn__form-box contact-form-box">
                <input type="text" name="userName" placeholder="Tên đăng nhập" aria-label="Tên đăng nhập" autoComplete="username" minLength={3} maxLength={255} required />
                <input
                  type="password"
                  name="password"
                  placeholder="Mật khẩu (ít nhất 8 ký tự)"
                  aria-label="Mật khẩu"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <input
                  type="password"
                  name="confirmpassword"
                  placeholder="Nhập lại mật khẩu"
                  aria-label="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
                <div className="btn-wrapper">
                  <button
                    className="theme-btn-1 btn reverse-color btn-block"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? 'Đang tạo tài khoản...' : 'TẠO TÀI KHOẢN'}
                  </button>
                </div>
                {error && <p role="alert" className="mt-3 text-red-600">{error}</p>}
              </form>
              <div className="by-agree text-center">
                <div className="go-to-btn mt-50">
                  <Link href="/login">ĐÃ CÓ TÀI KHOẢN? ĐĂNG NHẬP</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPrimary;
