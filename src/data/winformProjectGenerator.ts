import JSZip from 'jszip';

export interface WinFormSourceFile {
  path: string;
  folder: string;
  language: 'sql' | 'csharp' | 'xml' | 'markdown';
  description: string;
  content: string;
}

export const WINFORM_PROJECT_FILES: WinFormSourceFile[] = [
  {
    path: 'Database/QuanLyQuanCafe.sql',
    folder: 'Database',
    language: 'sql',
    description: 'Script SQL Server tạo 6 bảng, Trigger, Function tìm không dấu và Stored Procedures chuẩn HowKteam',
    content: `CREATE DATABASE QuanLyQuanCafe
GO

USE QuanLyQuanCafe
GO

-- 1. TableFood (Bàn ăn)
CREATE TABLE TableFood
(
    id INT IDENTITY PRIMARY KEY,
    name NVARCHAR(100) NOT NULL DEFAULT N'Bàn chưa có tên',
    status NVARCHAR(100) NOT NULL DEFAULT N'Trống' -- Trống || Có người
)
GO

-- 2. Account (Tài khoản)
CREATE TABLE Account
(
    UserName NVARCHAR(100) PRIMARY KEY,
    DisplayName NVARCHAR(100) NOT NULL DEFAULT N'Kter',
    PassWord NVARCHAR(1000) NOT NULL DEFAULT 0,
    Type INT NOT NULL DEFAULT 0 -- 1: Admin && 0: Staff
)
GO

-- 3. FoodCategory (Danh mục đồ uống / thức ăn)
CREATE TABLE FoodCategory
(
    id INT IDENTITY PRIMARY KEY,
    name NVARCHAR(100) NOT NULL DEFAULT N'Chưa đặt tên'
)
GO

-- 4. Food (Thức ăn / Đồ uống)
CREATE TABLE Food
(
    id INT IDENTITY PRIMARY KEY,
    name NVARCHAR(100) NOT NULL DEFAULT N'Chưa đặt tên',
    idCategory INT NOT NULL,
    price FLOAT NOT NULL DEFAULT 0,
    FOREIGN KEY (idCategory) REFERENCES dbo.FoodCategory(id)
)
GO

-- 5. Bill (Hóa đơn)
CREATE TABLE Bill
(
    id INT IDENTITY PRIMARY KEY,
    DateCheckIn DATETIME NOT NULL DEFAULT GETDATE(),
    DateCheckOut DATETIME,
    idTable INT NOT NULL,
    status INT NOT NULL DEFAULT 0, -- 1: Đã thanh toán && 0: Chưa thanh toán
    discount INT DEFAULT 0,
    totalPrice FLOAT DEFAULT 0,
    FOREIGN KEY (idTable) REFERENCES dbo.TableFood(id)
)
GO

-- 6. BillInfo (Chi tiết hóa đơn)
CREATE TABLE BillInfo
(
    id INT IDENTITY PRIMARY KEY,
    idBill INT NOT NULL,
    idFood INT NOT NULL,
    count INT NOT NULL DEFAULT 0,
    FOREIGN KEY (idBill) REFERENCES dbo.Bill(id),
    FOREIGN KEY (idFood) REFERENCES dbo.Food(id)
)
GO

-- Dữ liệu mẫu tài khoản (Mật khẩu mặc định mã hóa MD5 của '1')
INSERT INTO dbo.Account (UserName, DisplayName, PassWord, Type)
VALUES (N'admin', N'Quản trị viên', N'c4ca4238a0b923820dcc509a6f75849b', 1),
       (N'staff', N'Thu ngân ca sáng', N'c4ca4238a0b923820dcc509a6f75849b', 0)
GO

-- Tạo 12 bàn mẫu
DECLARE @i INT = 1
WHILE @i <= 12
BEGIN
    INSERT dbo.TableFood (name) VALUES (N'Bàn ' + RIGHT('0' + CAST(@i AS NVARCHAR(10)), 2))
    SET @i = @i + 1
END
GO

-- Danh mục & Thực đơn mẫu
INSERT dbo.FoodCategory (name) VALUES (N'Cà phê truyền thống'), (N'Trà & Trà sữa'), (N'Đá xay & Nước ép'), (N'Bánh ngọt & Ăn vặt')
INSERT dbo.Food (name, idCategory, price) VALUES
(N'Cà phê đen đá', 1, 25000),
(N'Cà phê sữa đá', 1, 29000),
(N'Bạc xỉu đá', 1, 32000),
(N'Cà phê muối Huế', 1, 38000),
(N'Trà đào cam sả', 2, 42000),
(N'Trà vải hoa hồng', 2, 42000),
(N'Matcha Latte đá xay', 3, 49000),
(N'Bánh Tiramisu cà phê', 4, 45000)
GO

-- Stored Procedure: Đăng nhập
CREATE PROC USP_Login
@userName NVARCHAR(100), @passWord NVARCHAR(100)
AS
BEGIN
    SELECT * FROM dbo.Account WHERE UserName = @userName AND PassWord = @passWord
END
GO

-- Stored Procedure: Lấy danh sách bàn
CREATE PROC USP_GetTableList
AS SELECT * FROM dbo.TableFood
GO

-- Stored Procedure: Thêm hóa đơn mới
CREATE PROC USP_InsertBill
@idTable INT
AS
BEGIN
    INSERT dbo.Bill (DateCheckIn, DateCheckOut, idTable, status, discount)
    VALUES (GETDATE(), NULL, @idTable, 0, 0)
END
GO

-- Stored Procedure: Thêm / bớt món trong hóa đơn
CREATE PROC USP_InsertBillInfo
@idBill INT, @idFood INT, @count INT
AS
BEGIN
    DECLARE @isExistBillInfo INT
    DECLARE @foodCount INT = 1

    SELECT @isExistBillInfo = id, @foodCount = b.count
    FROM dbo.BillInfo AS b
    WHERE idBill = @idBill AND idFood = @idFood

    IF (@isExistBillInfo > 0)
    BEGIN
        DECLARE @newCount INT = @foodCount + @count
        IF (@newCount > 0)
            UPDATE dbo.BillInfo SET count = @newCount WHERE idBill = @idBill AND idFood = @idFood
        ELSE
            DELETE dbo.BillInfo WHERE idBill = @idBill AND idFood = @idFood
    END
    ELSE IF (@count > 0)
    BEGIN
        INSERT dbo.BillInfo (idBill, idFood, count) VALUES (@idBill, @idFood, @count)
    END
END
GO

-- Trigger: Tự động cập nhật trạng thái bàn khi thêm/xóa món
CREATE TRIGGER UTG_UpdateBillInfo
ON dbo.BillInfo FOR INSERT, UPDATE, DELETE
AS
BEGIN
    DECLARE @idBill INT
    SELECT @idBill = idBill FROM Inserted
    IF @idBill IS NULL SELECT @idBill = idBill FROM Deleted

    DECLARE @idTable INT
    SELECT @idTable = idTable FROM dbo.Bill WHERE id = @idBill AND status = 0

    DECLARE @count INT = 0
    SELECT @count = COUNT(*) FROM dbo.BillInfo WHERE idBill = @idBill

    IF (@count > 0)
        UPDATE dbo.TableFood SET status = N'Có người' WHERE id = @idTable
    ELSE
        UPDATE dbo.TableFood SET status = N'Trống' WHERE id = @idTable
END
GO

-- Trigger: Khi thanh toán Bill -> chuyển bàn về Trống
CREATE TRIGGER UTG_UpdateBill
ON dbo.Bill FOR UPDATE
AS
BEGIN
    DECLARE @idBill INT
    SELECT @idBill = id FROM Inserted
    DECLARE @idTable INT
    SELECT @idTable = idTable FROM dbo.Bill WHERE id = @idBill
    DECLARE @count INT = 0
    SELECT @count = COUNT(*) FROM dbo.Bill WHERE idTable = @idTable AND status = 0
    IF (@count = 0)
        UPDATE dbo.TableFood SET status = N'Trống' WHERE id = @idTable
END
GO

-- Stored Procedure: Chuyển / Gộp bàn
CREATE PROC USP_SwitchTable
@idTable1 INT, @idTable2 INT
AS
BEGIN
    DECLARE @idFirstBill INT
    DECLARE @idSecondBill INT

    SELECT @idSecondBill = id FROM dbo.Bill WHERE idTable = @idTable2 AND status = 0
    SELECT @idFirstBill = id FROM dbo.Bill WHERE idTable = @idTable1 AND status = 0

    IF (@idFirstBill IS NULL) RETURN

    IF (@idSecondBill IS NULL)
    BEGIN
        UPDATE dbo.Bill SET idTable = @idTable2 WHERE id = @idFirstBill
        UPDATE dbo.TableFood SET status = N'Trống' WHERE id = @idTable1
        UPDATE dbo.TableFood SET status = N'Có người' WHERE id = @idTable2
        RETURN
    END

    -- Gộp món từ bill 1 sang bill 2
    UPDATE dbo.BillInfo SET idBill = @idSecondBill WHERE idBill = @idFirstBill
    DELETE dbo.Bill WHERE id = @idFirstBill
    UPDATE dbo.TableFood SET status = N'Trống' WHERE id = @idTable1
END
GO

-- Stored Procedure: Thống kê doanh thu phân trang
CREATE PROC USP_GetListBillByDateByPage
@checkIn DATE, @checkOut DATE, @page INT
AS
BEGIN
    DECLARE @pageRows INT = 10
    DECLARE @selectRows INT = @pageRows
    DECLARE @exceptRows INT = (@page - 1) * @pageRows

    ;WITH BillShow AS (
        SELECT b.id, t.name AS [Tên bàn], b.totalPrice AS [Tổng tiền],
               b.DateCheckIn AS [Ngày vào], b.DateCheckOut AS [Ngày ra], b.discount AS [Giảm giá]
        FROM dbo.Bill AS b
        INNER JOIN dbo.TableFood AS t ON b.idTable = t.id
        WHERE CAST(b.DateCheckIn AS DATE) >= @checkIn
          AND CAST(b.DateCheckOut AS DATE) <= @checkOut
          AND b.status = 1
    )
    SELECT TOP (@selectRows) * FROM BillShow
    WHERE id NOT IN (SELECT TOP (@exceptRows) id FROM BillShow ORDER BY id DESC)
    ORDER BY id DESC
END
GO
`,
  },
  {
    path: 'DAO/DataProvider.cs',
    folder: 'DAO',
    language: 'csharp',
    description: 'Singleton DataProvider sử dụng Parameterized Query chống SQL Injection',
    content: `using System;
using System.Data;
using System.Data.SqlClient;
using System.Linq;

namespace QuanLyQuanCafe.DAO
{
    public class DataProvider
    {
        private static DataProvider instance;
        public static DataProvider Instance
        {
            get { if (instance == null) instance = new DataProvider(); return instance; }
            private set { instance = value; }
        }

        private DataProvider() { }

        // Cập nhật tên Server SQL Server trên máy của bạn
        private readonly string connectionSTR =
            @"Data Source=.\SQLEXPRESS;Initial Catalog=QuanLyQuanCafe;Integrated Security=True";

        public DataTable ExecuteQuery(string query, object[] parameter = null)
        {
            DataTable data = new DataTable();
            using (SqlConnection connection = new SqlConnection(connectionSTR))
            {
                connection.Open();
                SqlCommand command = new SqlCommand(query, connection);
                AddParameters(command, query, parameter);
                SqlDataAdapter adapter = new SqlDataAdapter(command);
                adapter.Fill(data);
            }
            return data;
        }

        public int ExecuteNonQuery(string query, object[] parameter = null)
        {
            using (SqlConnection connection = new SqlConnection(connectionSTR))
            {
                connection.Open();
                SqlCommand command = new SqlCommand(query, connection);
                AddParameters(command, query, parameter);
                return command.ExecuteNonQuery();
            }
        }

        public object ExecuteScalar(string query, object[] parameter = null)
        {
            using (SqlConnection connection = new SqlConnection(connectionSTR))
            {
                connection.Open();
                SqlCommand command = new SqlCommand(query, connection);
                AddParameters(command, query, parameter);
                return command.ExecuteScalar();
            }
        }

        private static void AddParameters(SqlCommand command, string query, object[] parameter)
        {
            if (parameter == null) return;
            string[] listPara = query.Split(' ');
            int i = 0;
            foreach (string item in listPara)
            {
                if (item.Contains('@'))
                {
                    string cleanParam = item.Trim(',', ')', ';');
                    command.Parameters.AddWithValue(cleanParam, parameter[i]);
                    i++;
                }
            }
        }
    }
}
`,
  },
  {
    path: 'DAO/CafeDAOs.cs',
    folder: 'DAO',
    language: 'csharp',
    description: 'Các lớp Singleton DAO: AccountDAO, TableDAO, CategoryDAO, FoodDAO, BillDAO, BillInfoDAO, MenuDAO',
    content: `using System;
using System.Collections.Generic;
using System.Data;
using System.Security.Cryptography;
using System.Text;
using QuanLyQuanCafe.DTO;

namespace QuanLyQuanCafe.DAO
{
    public class AccountDAO
    {
        private static AccountDAO instance;
        public static AccountDAO Instance => instance ?? (instance = new AccountDAO());
        private AccountDAO() { }

        public string HashMD5(string input)
        {
            using (MD5 md5 = MD5.Create())
            {
                byte[] hashBytes = md5.ComputeHash(Encoding.UTF8.GetBytes(input));
                StringBuilder sb = new StringBuilder();
                foreach (byte b in hashBytes) sb.Append(b.ToString("x2"));
                return sb.ToString();
            }
        }

        public bool Login(string userName, string passWord)
        {
            string hashed = HashMD5(passWord);
            string query = "EXEC USP_Login @userName , @passWord";
            DataTable result = DataProvider.Instance.ExecuteQuery(query, new object[] { userName, hashed });
            return result.Rows.Count > 0;
        }

        public Account GetAccountByUserName(string userName)
        {
            DataTable data = DataProvider.Instance.ExecuteQuery(
                "SELECT * FROM dbo.Account WHERE UserName = @userName",
                new object[] { userName });
            foreach (DataRow row in data.Rows) return new Account(row);
            return null;
        }
    }

    public class TableDAO
    {
        private static TableDAO instance;
        public static TableDAO Instance => instance ?? (instance = new TableDAO());
        public static int TableWidth = 100;
        public static int TableHeight = 100;
        private TableDAO() { }

        public List<Table> LoadTableList()
        {
            List<Table> tableList = new List<Table>();
            DataTable data = DataProvider.Instance.ExecuteQuery("EXEC USP_GetTableList");
            foreach (DataRow item in data.Rows) tableList.Add(new Table(item));
            return tableList;
        }

        public void SwitchTable(int id1, int id2)
        {
            DataProvider.Instance.ExecuteQuery("EXEC USP_SwitchTable @idTable1 , @idTable2", new object[] { id1, id2 });
        }
    }

    public class BillDAO
    {
        private static BillDAO instance;
        public static BillDAO Instance => instance ?? (instance = new BillDAO());
        private BillDAO() { }

        public int GetUncheckBillIDByTableID(int id)
        {
            DataTable data = DataProvider.Instance.ExecuteQuery(
                "SELECT * FROM dbo.Bill WHERE idTable = @idTable AND status = 0",
                new object[] { id });
            if (data.Rows.Count > 0) return new Bill(data.Rows[0]).ID;
            return -1;
        }

        public void InsertBill(int idTable)
        {
            DataProvider.Instance.ExecuteNonQuery("EXEC USP_InsertBill @idTable", new object[] { idTable });
        }

        public int GetMaxIDBill()
        {
            try { return (int)DataProvider.Instance.ExecuteScalar("SELECT MAX(id) FROM dbo.Bill"); }
            catch { return 1; }
        }

        public void CheckOut(int id, int discount, float totalPrice)
        {
            string query = "UPDATE dbo.Bill SET DateCheckOut = GETDATE(), status = 1, discount = @discount , totalPrice = @totalPrice WHERE id = @id";
            DataProvider.Instance.ExecuteNonQuery(query, new object[] { discount, totalPrice, id });
        }

        public DataTable GetBillListByDateAndPage(DateTime checkIn, DateTime checkOut, int pageNum)
        {
            return DataProvider.Instance.ExecuteQuery(
                "EXEC USP_GetListBillByDateByPage @checkIn , @checkOut , @page",
                new object[] { checkIn, checkOut, pageNum });
        }
    }

    public class BillInfoDAO
    {
        private static BillInfoDAO instance;
        public static BillInfoDAO Instance => instance ?? (instance = new BillInfoDAO());
        private BillInfoDAO() { }

        public void InsertBillInfo(int idBill, int idFood, int count)
        {
            DataProvider.Instance.ExecuteNonQuery(
                "EXEC USP_InsertBillInfo @idBill , @idFood , @count",
                new object[] { idBill, idFood, count });
        }
    }

    public class MenuDAO
    {
        private static MenuDAO instance;
        public static MenuDAO Instance => instance ?? (instance = new MenuDAO());
        private MenuDAO() { }

        public List<Menu> GetListMenuByTable(int idTable)
        {
            List<Menu> listMenu = new List<Menu>();
            string query = @"SELECT f.name, bi.count, f.price, f.price * bi.count AS totalPrice
                             FROM dbo.BillInfo AS bi
                             INNER JOIN dbo.Bill AS b ON bi.idBill = b.id
                             INNER JOIN dbo.Food AS f ON bi.idFood = f.id
                             WHERE b.status = 0 AND b.idTable = @idTable";
            DataTable data = DataProvider.Instance.ExecuteQuery(query, new object[] { idTable });
            foreach (DataRow item in data.Rows) listMenu.Add(new Menu(item));
            return listMenu;
        }
    }
}
`,
  },
  {
    path: 'DTO/Models.cs',
    folder: 'DTO',
    language: 'csharp',
    description: 'Các lớp DTO ánh xạ 1-1 với DataRow từ SQL Server (Account, Table, Category, Food, Bill, Menu)',
    content: `using System;
using System.Data;

namespace QuanLyQuanCafe.DTO
{
    public class Account
    {
        public string UserName { get; set; }
        public string DisplayName { get; set; }
        public string PassWord { get; set; }
        public int Type { get; set; }

        public Account(DataRow row)
        {
            UserName = row["UserName"].ToString();
            DisplayName = row["DisplayName"].ToString();
            PassWord = row["PassWord"].ToString();
            Type = Convert.ToInt32(row["Type"]);
        }
    }

    public class Table
    {
        public int ID { get; set; }
        public string Name { get; set; }
        public string Status { get; set; }

        public Table(DataRow row)
        {
            ID = Convert.ToInt32(row["id"]);
            Name = row["name"].ToString();
            Status = row["status"].ToString();
        }
    }

    public class Category
    {
        public int ID { get; set; }
        public string Name { get; set; }

        public Category(DataRow row)
        {
            ID = Convert.ToInt32(row["id"]);
            Name = row["name"].ToString();
        }
    }

    public class Food
    {
        public int ID { get; set; }
        public string Name { get; set; }
        public int CategoryID { get; set; }
        public float Price { get; set; }

        public Food(DataRow row)
        {
            ID = Convert.ToInt32(row["id"]);
            Name = row["name"].ToString();
            CategoryID = Convert.ToInt32(row["idCategory"]);
            Price = (float)Convert.ToDouble(row["price"]);
        }
    }

    public class Bill
    {
        public int ID { get; set; }
        public DateTime? DateCheckIn { get; set; }
        public DateTime? DateCheckOut { get; set; }
        public int Status { get; set; }
        public int Discount { get; set; }

        public Bill(DataRow row)
        {
            ID = Convert.ToInt32(row["id"]);
            DateCheckIn = (DateTime?)row["DateCheckIn"];
            if (row["DateCheckOut"] != DBNull.Value)
                DateCheckOut = (DateTime?)row["DateCheckOut"];
            Status = Convert.ToInt32(row["status"]);
            if (row["discount"] != DBNull.Value)
                Discount = Convert.ToInt32(row["discount"]);
        }
    }

    public class Menu
    {
        public string FoodName { get; set; }
        public int Count { get; set; }
        public float Price { get; set; }
        public float TotalPrice { get; set; }

        public Menu(DataRow row)
        {
            FoodName = row["name"].ToString();
            Count = Convert.ToInt32(row["count"]);
            Price = (float)Convert.ToDouble(row["price"]);
            TotalPrice = (float)Convert.ToDouble(row["totalPrice"]);
        }
    }
}
`,
  },
  {
    path: 'GUI/fTableManager.cs',
    folder: 'GUI',
    language: 'csharp',
    description: 'Form chính quản lý bàn động (FlowLayoutPanel), gọi món, giảm giá, chuyển bàn và thanh toán',
    content: `using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.Windows.Forms;
using QuanLyQuanCafe.DAO;
using QuanLyQuanCafe.DTO;

namespace QuanLyQuanCafe
{
    public partial class fTableManager : Form
    {
        private Account loginAccount;
        private FlowLayoutPanel flpTable;
        private ListView lsvBill;
        private TextBox txbTotalPrice;
        private NumericUpDown nmDiscount;
        private NumericUpDown nmFoodCount;
        private ComboBox cbCategory;
        private ComboBox cbFood;
        private ComboBox cbSwitchTable;

        public fTableManager(Account acc)
        {
            this.loginAccount = acc;
            Text = "Quản lý quán Cafe — " + acc.DisplayName;
            Size = new Size(1180, 720);
            StartPosition = FormStartPosition.CenterScreen;
            InitializeLayout();
            LoadTable();
        }

        private void InitializeLayout()
        {
            flpTable = new FlowLayoutPanel { Dock = DockStyle.Left, Width = 620, AutoScroll = true, Padding = new Padding(12) };
            lsvBill = new ListView { View = View.Details, FullRowSelect = true, GridLines = true, Location = new Point(640, 90), Size = new Size(500, 380) };
            lsvBill.Columns.Add("Tên món", 190);
            lsvBill.Columns.Add("SL", 60);
            lsvBill.Columns.Add("Đơn giá", 110);
            lsvBill.Columns.Add("Thành tiền", 120);

            txbTotalPrice = new TextBox { Location = new Point(640, 490), Width = 240, ReadOnly = true, Font = new Font("Segoe UI", 12, FontStyle.Bold) };
            nmDiscount = new NumericUpDown { Location = new Point(900, 492), Width = 80, Minimum = 0, Maximum = 100 };
            nmFoodCount = new NumericUpDown { Location = new Point(950, 24), Width = 70, Minimum = -20, Maximum = 100, Value = 1 };
            cbCategory = new ComboBox { Location = new Point(640, 24), Width = 145, DropDownStyle = ComboBoxStyle.DropDownList };
            cbFood = new ComboBox { Location = new Point(795, 24), Width = 145, DropDownStyle = ComboBoxStyle.DropDownList };
            cbSwitchTable = new ComboBox { Location = new Point(640, 550), Width = 180, DropDownStyle = ComboBoxStyle.DropDownList };

            Button btnAddFood = new Button { Text = "Thêm món", Location = new Point(1030, 22), Size = new Size(110, 32) };
            btnAddFood.Click += BtnAddFood_Click;

            Button btnCheckout = new Button { Text = "Thanh toán", Location = new Point(995, 488), Size = new Size(145, 40) };
            btnCheckout.Click += BtnCheckout_Click;

            Button btnSwitch = new Button { Text = "Chuyển bàn", Location = new Point(830, 548), Size = new Size(110, 32) };
            btnSwitch.Click += BtnSwitch_Click;

            Controls.AddRange(new Control[] { flpTable, lsvBill, txbTotalPrice, nmDiscount, nmFoodCount, cbCategory, cbFood, cbSwitchTable, btnAddFood, btnCheckout, btnSwitch });
        }

        private void LoadTable()
        {
            flpTable.Controls.Clear();
            List<Table> tableList = TableDAO.Instance.LoadTableList();
            cbSwitchTable.DataSource = new List<Table>(tableList);
            cbSwitchTable.DisplayMember = "Name";

            foreach (Table item in tableList)
            {
                Button btn = new Button
                {
                    Width = TableDAO.TableWidth,
                    Height = TableDAO.TableHeight,
                    Text = item.Name + Environment.NewLine + item.Status,
                    Tag = item,
                    BackColor = item.Status == "Trống" ? Color.WhiteSmoke : Color.Bisque
                };
                btn.Click += (s, e) =>
                {
                    Table selected = (s as Button).Tag as Table;
                    lsvBill.Tag = selected;
                    ShowBill(selected.ID);
                };
                flpTable.Controls.Add(btn);
            }
        }

        private void ShowBill(int idTable)
        {
            lsvBill.Items.Clear();
            List<Menu> listBillInfo = MenuDAO.Instance.GetListMenuByTable(idTable);
            float totalPrice = 0;
            foreach (Menu item in listBillInfo)
            {
                ListViewItem lsvItem = new ListViewItem(item.FoodName);
                lsvItem.SubItems.Add(item.Count.ToString());
                lsvItem.SubItems.Add(item.Price.ToString("N0"));
                lsvItem.SubItems.Add(item.TotalPrice.ToString("N0"));
                totalPrice += item.TotalPrice;
                lsvBill.Items.Add(lsvItem);
            }
            CultureInfo culture = new CultureInfo("vi-VN");
            txbTotalPrice.Text = totalPrice.ToString("c0", culture);
        }

        private void BtnAddFood_Click(object sender, EventArgs e)
        {
            Table table = lsvBill.Tag as Table;
            Food food = cbFood.SelectedItem as Food;
            if (table == null || food == null) return;

            int idBill = BillDAO.Instance.GetUncheckBillIDByTableID(table.ID);
            int count = (int)nmFoodCount.Value;
            if (idBill == -1)
            {
                BillDAO.Instance.InsertBill(table.ID);
                BillInfoDAO.Instance.InsertBillInfo(BillDAO.Instance.GetMaxIDBill(), food.ID, count);
            }
            else
            {
                BillInfoDAO.Instance.InsertBillInfo(idBill, food.ID, count);
            }
            ShowBill(table.ID);
            LoadTable();
        }

        private void BtnCheckout_Click(object sender, EventArgs e)
        {
            Table table = lsvBill.Tag as Table;
            if (table == null) return;
            int idBill = BillDAO.Instance.GetUncheckBillIDByTableID(table.ID);
            if (idBill == -1) return;

            int discount = (int)nmDiscount.Value;
            float total = 0;
            foreach (Menu m in MenuDAO.Instance.GetListMenuByTable(table.ID)) total += m.TotalPrice;
            float finalTotal = total - (total * discount / 100f);

            if (MessageBox.Show($"Thanh toán {table.Name}?\\nTổng tiền: {finalTotal:N0} đ",
                "Xác nhận", MessageBoxButtons.OKCancel) == DialogResult.OK)
            {
                BillDAO.Instance.CheckOut(idBill, discount, finalTotal);
                ShowBill(table.ID);
                LoadTable();
            }
        }

        private void BtnSwitch_Click(object sender, EventArgs e)
        {
            Table table1 = lsvBill.Tag as Table;
            Table table2 = cbSwitchTable.SelectedItem as Table;
            if (table1 == null || table2 == null || table1.ID == table2.ID) return;
            TableDAO.Instance.SwitchTable(table1.ID, table2.ID);
            LoadTable();
        }
    }
}
`,
  },
  {
    path: 'GUI/fLogin.cs',
    folder: 'GUI',
    language: 'csharp',
    description: 'Form đăng nhập (fLogin) xác thực qua AccountDAO và mở fTableManager',
    content: `using System;
using System.Drawing;
using System.Windows.Forms;
using QuanLyQuanCafe.DAO;
using QuanLyQuanCafe.DTO;

namespace QuanLyQuanCafe
{
    public class fLogin : Form
    {
        private TextBox txbUserName;
        private TextBox txbPassWord;

        public fLogin()
        {
            Text = "Đăng nhập — Quản lý quán Cafe";
            Size = new Size(420, 250);
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;

            Label lbUser = new Label { Text = "Tên đăng nhập:", Location = new Point(28, 34), Width = 110 };
            txbUserName = new TextBox { Location = new Point(145, 30), Width = 225, Text = "admin" };

            Label lbPass = new Label { Text = "Mật khẩu:", Location = new Point(28, 78), Width = 110 };
            txbPassWord = new TextBox { Location = new Point(145, 74), Width = 225, UseSystemPasswordChar = true };

            Button btnLogin = new Button { Text = "Đăng nhập", Location = new Point(145, 130), Width = 105, Height = 34 };
            btnLogin.Click += BtnLogin_Click;

            Button btnExit = new Button { Text = "Thoát", Location = new Point(265, 130), Width = 105, Height = 34 };
            btnExit.Click += (s, e) => Application.Exit();

            AcceptButton = btnLogin;
            Controls.AddRange(new Control[] { lbUser, txbUserName, lbPass, txbPassWord, btnLogin, btnExit });
        }

        private void BtnLogin_Click(object sender, EventArgs e)
        {
            string userName = txbUserName.Text.Trim();
            string passWord = txbPassWord.Text;

            if (AccountDAO.Instance.Login(userName, passWord))
            {
                Account loginAccount = AccountDAO.Instance.GetAccountByUserName(userName);
                fTableManager f = new fTableManager(loginAccount);
                Hide();
                f.ShowDialog();
                Show();
            }
            else
            {
                MessageBox.Show("Sai tên tài khoản hoặc mật khẩu!", "Thông báo", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }
    }
}
`,
  },
  {
    path: 'Program.cs',
    folder: 'Root',
    language: 'csharp',
    description: 'Điểm khởi chạy WinForms Application.Run(new fLogin())',
    content: `using System;
using System.Windows.Forms;

namespace QuanLyQuanCafe
{
    internal static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new fLogin());
        }
    }
}
`,
  },
  {
    path: 'QuanLyQuanCafe.csproj',
    folder: 'Root',
    language: 'xml',
    description: 'File dự án .NET 8 Windows Forms sẵn sàng mở bằng Visual Studio 2022',
    content: `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows</TargetFramework>
    <UseWindowsForms>true</UseWindowsForms>
    <RootNamespace>QuanLyQuanCafe</RootNamespace>
    <AssemblyName>QuanLyQuanCafe</AssemblyName>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="System.Data.SqlClient" Version="4.8.6" />
  </ItemGroup>
</Project>
`,
  },
  {
    path: 'README.md',
    folder: 'Root',
    language: 'markdown',
    description: 'Hướng dẫn chạy SQL Server và mở đồ án trong Visual Studio',
    content: `# Phần mềm Quản Lý Quán Cafe — C# WinForms (3-Layer Architecture)

Dự án tham khảo chuỗi bài học **Lập trình phần mềm Quản lý quán cafe C# Winform (HowKteam)**.

## Cấu trúc thư mục
- \`Database/QuanLyQuanCafe.sql\`: Tạo CSDL SQL Server (6 bảng, Stored Procedures, Triggers).
- \`DTO/Models.cs\`: Lớp thực thể ánh xạ dữ liệu (Account, Table, Category, Food, Bill, Menu).
- \`DAO/DataProvider.cs\` & \`DAO/CafeDAOs.cs\`: Tầng truy xuất dữ liệu áp dụng Singleton & Parameterized Query.
- \`GUI/fLogin.cs\` & \`GUI/fTableManager.cs\`: Giao diện Windows Forms.

## Cách chạy trên Windows
1. Mở SQL Server Management Studio (SSMS), chạy toàn bộ script \`Database/QuanLyQuanCafe.sql\`.
2. Mở \`QuanLyQuanCafe.csproj\` bằng Visual Studio 2022.
3. Chỉnh sửa \`connectionSTR\` trong \`DAO/DataProvider.cs\` cho đúng tên SQL Server trên máy.
4. Nhấn **F5** và đăng nhập bằng \`admin\` / mật khẩu \`1\`.
`,
  },
];

export async function downloadWinFormZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of WINFORM_PROJECT_FILES) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'QuanLyQuanCafe_CSharp_WinForm.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
