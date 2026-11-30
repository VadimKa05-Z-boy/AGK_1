package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"sort"
	"strings"
	"sync"
	"time"
)

type Att struct {
	ID   string `json:"id"`
	Kind string `json:"kind"`
	Name string `json:"name"`
	URL  string `json:"url"`
	Size int64  `json:"size,omitempty"`
}
type Entry struct {
	ID          string    `json:"id"`
	Kind        string    `json:"kind"`
	Source      string    `json:"source"`
	Text        string    `json:"text"`
	Author      string    `json:"author"`
	CreatedAt   time.Time `json:"createdAt"`
	Attachments []Att     `json:"attachments"`
}
type Zone struct {
	ID       string  `json:"id"`
	Name     string  `json:"name"`
	Kind     string  `json:"kind"`
	Lat      float64 `json:"lat"`
	Lon      float64 `json:"lon"`
	City     string  `json:"city"`
	Capacity int     `json:"capacity"`
}
type Vehicle struct {
	ID             string    `json:"id"`
	VIN            string    `json:"vin"`
	Model          string    `json:"model"`
	Option         string    `json:"option"`
	Equipment      string    `json:"equipment"`
	StatusSap      string    `json:"statusSap"`
	Status         string    `json:"status"`
	Location       string    `json:"location"`
	Mileage        int       `json:"mileage"`
	ScheduleNumber string    `json:"scheduleNumber"`
	Archive        bool      `json:"archive"`
	Color          string    `json:"color"`
	ColorName      string    `json:"colorName,omitempty"`
	ZoneID         string    `json:"zoneId"`
	Spot           string    `json:"spot"`
	Photos         []string  `json:"photos"`
	Entries        []Entry   `json:"entries"`
	UpdatedAt      time.Time `json:"updatedAt"`
}
type User struct {
	ID           int64      `json:"id"`
	Name         string     `json:"name"`
	PasswordHash string     `json:"-"`
	Role         string     `json:"role"`
	Status       string     `json:"status"`
	Avatar       string     `json:"avatar,omitempty"`
	CreatedAt    time.Time  `json:"createdAt"`
	LastSeen     *time.Time `json:"lastSeen"`
}
type Audit struct {
	ID        int64     `json:"id"`
	TS        time.Time `json:"ts"`
	Actor     string    `json:"actor"`
	ActorRole string    `json:"actorRole"`
	Action    string    `json:"action"`
	Target    string    `json:"target"`
	Details   string    `json:"details"`
}
type DB struct {
	mu         sync.Mutex
	Users      []User    `json:"users"`
	Vehicles   []Vehicle `json:"vehicles"`
	Zones      []Zone    `json:"zones"`
	Audit      []Audit   `json:"audit"`
	NextUserID int64     `json:"nextUserId"`
	NextAudID  int64     `json:"nextAudId"`
}

var db = &DB{NextUserID: 1, NextAudID: 1}
var tokens = map[string]session{}
var tokMu sync.Mutex

type session struct {
	UserID int64
	Name   string
	Role   string
	Exp    time.Time
}
type ctxKey string

func hash(pw, salt string) string {
	h := sha256.Sum256([]byte(salt + ":" + pw))
	return salt + ":" + hex.EncodeToString(h[:])
}
func check(pw, stored string) bool {
	p := strings.SplitN(stored, ":", 2)
	return len(p) == 2 && hash(pw, p[0]) == stored
}
func rnd(n int) string { b := make([]byte, n); rand.Read(b); return hex.EncodeToString(b) }
func save()            { b, _ := json.MarshalIndent(db, "", "  "); os.WriteFile("data.json", b, 0644) }
func load() {
	if b, e := os.ReadFile("data.json"); e == nil {
		json.Unmarshal(b, db)
	}
}
func (d *DB) log(a, r, ac, t, de string) {
	d.Audit = append([]Audit{{ID: d.NextAudID, TS: time.Now(), Actor: a, ActorRole: r, Action: ac, Target: t, Details: de}}, d.Audit...)
	d.NextAudID++
	if len(d.Audit) > 500 {
		d.Audit = d.Audit[:500]
	}
}
func online(u User) bool { return u.LastSeen != nil && time.Since(*u.LastSeen) < 70*time.Second }
func userDTO(u User) map[string]any {
	var ls any
	if u.LastSeen != nil {
		ls = u.LastSeen.Format(time.RFC3339)
	}
	return map[string]any{"id": u.ID, "name": u.Name, "role": u.Role, "status": u.Status, "avatar": u.Avatar, "createdAt": u.CreatedAt.Format(time.RFC3339), "lastSeen": ls, "online": online(u)}
}
func vehicleDTO(v Vehicle) map[string]any {
	es := append([]Entry{}, v.Entries...)
	sort.Slice(es, func(i, j int) bool { return es[i].CreatedAt.After(es[j].CreatedAt) })
	eds := []map[string]any{}
	for _, e := range es {
		at := e.Attachments
		if at == nil {
			at = []Att{}
		}
		eds = append(eds, map[string]any{"id": e.ID, "kind": e.Kind, "source": e.Source, "text": e.Text, "author": e.Author, "createdAt": e.CreatedAt.Format(time.RFC3339), "attachments": at})
	}
	ph := v.Photos
	if ph == nil {
		ph = []string{}
	}
	return map[string]any{"id": v.ID, "vin": v.VIN, "model": v.Model, "option": v.Option, "equipment": v.Equipment,
		"statusSap": v.StatusSap, "status": v.Status, "location": v.Location, "mileage": v.Mileage,
		"scheduleNumber": v.ScheduleNumber, "archive": v.Archive, "color": v.Color, "colorName": v.ColorName,
		"zoneId": v.ZoneID, "spot": v.Spot, "photos": ph, "entries": eds}
}
func wj(w http.ResponseWriter, c int, v any) {
	w.Header().Set("Content-Type", "application/json;charset=utf-8")
	w.WriteHeader(c)
	json.NewEncoder(w).Encode(v)
}
func fail(w http.ResponseWriter, c int, m string) { wj(w, c, map[string]string{"message": m}) }
func body(r *http.Request, v any) error           { return json.NewDecoder(r.Body).Decode(v) }
func uname(r *http.Request) string                { return r.Context().Value(ctxKey("uname")).(string) }
func urole(r *http.Request) string                { return r.Context().Value(ctxKey("urole")).(string) }
func uid(r *http.Request) int64                   { return r.Context().Value(ctxKey("uid")).(int64) }
func findUser(id int64) *User {
	for i := range db.Users {
		if db.Users[i].ID == id {
			return &db.Users[i]
		}
	}
	return nil
}
func findVehicle(id string) *Vehicle {
	for i := range db.Vehicles {
		if db.Vehicles[i].ID == id {
			return &db.Vehicles[i]
		}
	}
	return nil
}
func zoneName(id string) string {
	for _, z := range db.Zones {
		if z.ID == id {
			return z.Name
		}
	}
	if id == "" {
		return "не назначено"
	}
	return id
}
func resolveZone(loc string) string {
	n := strings.ToLower(strings.ReplaceAll(loc, "ё", "е"))
	var b strings.Builder
	for _, r := range n {
		if (r >= 'a' && r <= 'z') || (r >= 'а' && r <= 'я') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		}
	}
	s := b.String()
	switch {
	case strings.Contains(s, "калуг"):
		return "z-kaluga"
	case strings.Contains(s, "бронниц"):
		return "z-bron"
	case strings.Contains(s, "беларус"), strings.Contains(s, "белорус"):
		return "z-bel"
	case strings.Contains(s, "нами"):
		return "z-nami"
	}
	return ""
}
func abbrev(s string) string {
	if len(s) > 120 {
		return s[:120] + "…"
	}
	return s
}
func auth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		t := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		tokMu.Lock()
		s, ok := tokens[t]
		tokMu.Unlock()
		if !ok || time.Now().After(s.Exp) {
			fail(w, 401, "Требуется вход")
			return
		}
		ctx := context.WithValue(r.Context(), ctxKey("uid"), s.UserID)
		ctx = context.WithValue(ctx, ctxKey("uname"), s.Name)
		ctx = context.WithValue(ctx, ctxKey("urole"), s.Role)
		next(w, r.WithContext(ctx))
	}
}
func adminOnly(next http.HandlerFunc) http.HandlerFunc {
	return auth(func(w http.ResponseWriter, r *http.Request) {
		if r.Context().Value(ctxKey("urole")) != "ADMIN" {
			fail(w, 403, "Только администратор")
			return
		}
		next(w, r)
	})
}
func moveEntry(v *Vehicle, from, to, note string) {
	v.Entries = append(v.Entries, Entry{
		ID: v.ID + "-m" + rnd(4), Kind: "history", Source: "system",
		Text:   "Перемещён: " + from + " → " + to + "." + note,
		Author: "Система", CreatedAt: time.Now(), Attachments: []Att{},
	})
}
func seed() {
	if len(db.Zones) == 0 {
		db.Zones = append(db.Zones,
			Zone{ID: "z-kaluga", Name: "Калуга / наша парковка", Kind: "parking", Lat: 54.5293, Lon: 36.2754, City: "Калуга", Capacity: 24},
			Zone{ID: "z-nami", Name: "НАМИ / испытания", Kind: "test", Lat: 55.8070, Lon: 37.4520, City: "Москва", Capacity: 0},
			Zone{ID: "z-bron", Name: "Бронницы / испытания", Kind: "test", Lat: 55.4204, Lon: 38.2656, City: "Бронницы", Capacity: 0},
			Zone{ID: "z-bel", Name: "Республика Беларусь / испытания", Kind: "test", Lat: 53.9006, Lon: 27.5590, City: "Минск", Capacity: 0})
	}
	if len(db.Users) == 0 {
		now := time.Now()
		db.Users = append(db.Users,
			User{ID: db.NextUserID, Name: "admin", PasswordHash: hash("admin123", rnd(8)), Role: "ADMIN", Status: "ACTIVE", CreatedAt: now, LastSeen: &now},
			User{ID: db.NextUserID + 1, Name: "Ваня", PasswordHash: hash("vanya123", rnd(8)), Role: "WORKER", Status: "PENDING", CreatedAt: now})
		db.NextUserID += 2
		db.log("system", "ADMIN", "SEED", "admin", "Создан стартовый администратор admin / admin123")
	}
	if len(db.Vehicles) == 0 {
		db.Vehicles = append(db.Vehicles, Vehicle{
			ID: "seed-1", VIN: "AAAAA11A1AA111111", Model: "Omoda C5", Option: "1.5 L turbo AAAA4A11A 111AAA FWD",
			Equipment: "Ultimate", StatusSap: "DRV", Status: "НЗП", Location: "Республика Беларусь/ испытания",
			Mileage: 10, Color: "#ffffff", ColorName: "белый", ZoneID: "z-bel",
			Photos: []string{
				"https://images.unsplash.com/photo-1503376763036-066120622c74?auto=format&fit=crop&w=1600&q=80",
				"https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1600&q=80",
				"https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1600&q=80"},
			Entries: []Entry{
				{ID: "seed-1-e1", Kind: "comment", Source: "excel", Text: "Имеет повреждения на крышке багажника (не критично).\nБланк проверки пройден.\nНа испытания в Беларусь", Author: "Импорт Excel", CreatedAt: time.Now(), Attachments: []Att{}},
				{ID: "seed-1-h1", Kind: "history", Source: "excel", Text: "Автомобиль получен с линии и поставлен на парковку 1.", Author: "Импорт Excel", CreatedAt: time.Now(), Attachments: []Att{}}},
			UpdatedAt: time.Now()})
	}
	save()
}

func main() {
	load()
	db.mu.Lock()
	seed()
	for i := range db.Vehicles {
		if db.Vehicles[i].ZoneID == "" {
			db.Vehicles[i].ZoneID = resolveZone(db.Vehicles[i].Location)
		}
	}
	save()
	db.mu.Unlock()

	mux := http.NewServeMux()

	mux.HandleFunc("POST /api/auth/register", func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Name, Role, Password string }
		if body(r, &in) != nil {
			fail(w, 400, "Некорректные данные")
			return
		}
		db.mu.Lock()
		defer db.mu.Unlock()
		name := strings.TrimSpace(in.Name)
		if len(name) < 2 {
			fail(w, 400, "Имя слишком короткое")
			return
		}
		if len(in.Password) < 4 {
			fail(w, 400, "Пароль минимум 4 символа")
			return
		}
		for _, u := range db.Users {
			if u.Name == name {
				fail(w, 409, "Имя уже занято")
				return
			}
		}
		role := "WORKER"
		if in.Role == "ADMIN" {
			role = "ADMIN"
		}
		u := User{ID: db.NextUserID, Name: name, PasswordHash: hash(in.Password, rnd(8)), Role: role, Status: "PENDING", CreatedAt: time.Now()}
		db.NextUserID++
		db.Users = append(db.Users, u)
		db.log(name, role, "REGISTER", name, "Заявка на регистрацию, роль "+role)
		save()
		wj(w, 200, userDTO(u))
	})

	mux.HandleFunc("POST /api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Name, Password string }
		if body(r, &in) != nil {
			fail(w, 400, "Некорректные данные")
			return
		}
		db.mu.Lock()
		defer db.mu.Unlock()
		var u *User
		for i := range db.Users {
			if db.Users[i].Name == strings.TrimSpace(in.Name) {
				u = &db.Users[i]
			}
		}
		if u == nil || !check(in.Password, u.PasswordHash) {
			fail(w, 401, "Неверное имя или пароль")
			return
		}
		if u.Status == "PENDING" {
			fail(w, 403, "Заявка ожидает подтверждения администратора")
			return
		}
		if u.Status == "BLOCKED" {
			fail(w, 403, "Доступ заблокирован")
			return
		}
		now := time.Now()
		u.LastSeen = &now
		t := rnd(24)
		tokMu.Lock()
		tokens[t] = session{UserID: u.ID, Name: u.Name, Role: u.Role, Exp: now.Add(12 * time.Hour)}
		tokMu.Unlock()
		db.log(u.Name, u.Role, "LOGIN", u.Name, "Вход в систему")
		save()
		wj(w, 200, map[string]any{"token": t, "user": userDTO(*u)})
	})

	mux.HandleFunc("GET /api/auth/me", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		u := findUser(uid(r))
		if u == nil {
			fail(w, 404, "Пользователь не найден")
			return
		}
		wj(w, 200, userDTO(*u))
	}))

	mux.HandleFunc("POST /api/auth/logout", auth(func(w http.ResponseWriter, r *http.Request) {
		t := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
		tokMu.Lock()
		delete(tokens, t)
		tokMu.Unlock()
		db.mu.Lock()
		db.log(uname(r), urole(r), "LOGOUT", uname(r), "Выход из системы")
		save()
		db.mu.Unlock()
		wj(w, 200, map[string]bool{"ok": true})
	}))

	mux.HandleFunc("POST /api/presence/heartbeat", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		if u := findUser(uid(r)); u != nil {
			now := time.Now()
			u.LastSeen = &now
			save()
		}
		wj(w, 200, map[string]bool{"ok": true})
	}))

	mux.HandleFunc("GET /api/presence/online", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		out := []map[string]any{}
		for _, u := range db.Users {
			if online(u) {
				out = append(out, userDTO(u))
			}
		}
		wj(w, 200, out)
	}))

	mux.HandleFunc("GET /api/admin/users", adminOnly(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		out := []map[string]any{}
		for _, u := range db.Users {
			out = append(out, userDTO(u))
		}
		wj(w, 200, out)
	}))

	mux.HandleFunc("PATCH /api/admin/users/{id}", adminOnly(func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Role, Status *string }
		body(r, &in)
		db.mu.Lock()
		defer db.mu.Unlock()
		var id int64
		fmt.Sscanf(r.PathValue("id"), "%d", &id)
		u := findUser(id)
		if u == nil {
			fail(w, 404, "Пользователь не найден")
			return
		}
		if in.Role != nil && *in.Role != u.Role {
			db.log(uname(r), urole(r), "ROLE_CHANGE", u.Name, u.Role+" → "+*in.Role)
			u.Role = *in.Role
		}
		if in.Status != nil && *in.Status != u.Status {
			db.log(uname(r), urole(r), "STATUS_CHANGE", u.Name, u.Status+" → "+*in.Status)
			u.Status = *in.Status
		}
		save()
		wj(w, 200, userDTO(*u))
	}))

	mux.HandleFunc("PATCH /api/admin/users/{id}/password", adminOnly(func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Password string }
		if body(r, &in) != nil {
			fail(w, 400, "Некорректные данные")
			return
		}
		if len(in.Password) < 4 {
			fail(w, 400, "Пароль минимум 4 символа")
			return
		}
		db.mu.Lock()
		defer db.mu.Unlock()
		var id int64
		fmt.Sscanf(r.PathValue("id"), "%d", &id)
		u := findUser(id)
		if u == nil {
			fail(w, 404, "Пользователь не найден")
			return
		}
		u.PasswordHash = hash(in.Password, rnd(8))
		db.log(uname(r), urole(r), "PASSWORD_CHANGE", u.Name, "Пароль изменён администратором")
		save()
		wj(w, 200, map[string]bool{"ok": true})
	}))

	mux.HandleFunc("DELETE /api/admin/users/{id}", adminOnly(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		var id int64
		fmt.Sscanf(r.PathValue("id"), "%d", &id)
		if id == uid(r) {
			fail(w, 400, "Нельзя удалить себя")
			return
		}
		u := findUser(id)
		if u == nil {
			fail(w, 404, "Пользователь не найден")
			return
		}
		for i := range db.Users {
			if db.Users[i].ID == id {
				db.Users = append(db.Users[:i], db.Users[i+1:]...)
				break
			}
		}
		db.log(uname(r), urole(r), "USER_DELETE", u.Name, "Удалён пользователь")
		save()
		wj(w, 200, map[string]bool{"ok": true})
	}))

	mux.HandleFunc("GET /api/audit", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		wj(w, 200, db.Audit)
	}))

	mux.HandleFunc("GET /api/profile", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		u := findUser(uid(r))
		if u == nil {
			fail(w, 404, "Не найден")
			return
		}
		wj(w, 200, map[string]any{
			"id": u.ID, "name": u.Name, "role": u.Role,
			"avatar": u.Avatar, "createdAt": u.CreatedAt.Format(time.RFC3339),
		})
	}))

	mux.HandleFunc("PATCH /api/profile", auth(func(w http.ResponseWriter, r *http.Request) {
		var in struct{ Name, Password, Avatar *string }
		body(r, &in)
		db.mu.Lock()
		defer db.mu.Unlock()
		u := findUser(uid(r))
		if u == nil {
			fail(w, 404, "Не найден")
			return
		}
		if in.Name != nil && *in.Name != u.Name && len(*in.Name) >= 2 {
			db.log(u.Name, u.Role, "NAME_CHANGE", u.Name, u.Name+" → "+*in.Name)
			u.Name = *in.Name
		}
		if in.Password != nil && len(*in.Password) >= 4 {
			u.PasswordHash = hash(*in.Password, rnd(8))
			db.log(u.Name, u.Role, "PASSWORD_CHANGE", u.Name, "Пароль изменён")
		}
		if in.Avatar != nil {
			u.Avatar = *in.Avatar
		}
		save()
		wj(w, 200, map[string]any{"id": u.ID, "name": u.Name, "role": u.Role, "avatar": u.Avatar})
	}))

	mux.HandleFunc("GET /api/zones", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		wj(w, 200, db.Zones)
	}))

	mux.HandleFunc("GET /api/vehicles", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		out := []map[string]any{}
		for _, v := range db.Vehicles {
			out = append(out, vehicleDTO(v))
		}
		wj(w, 200, out)
	}))

	mux.HandleFunc("GET /api/vehicles/{id}", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		v := findVehicle(r.PathValue("id"))
		if v == nil {
			fail(w, 404, "Автомобиль не найден")
			return
		}
		wj(w, 200, vehicleDTO(*v))
	}))

	mux.HandleFunc("POST /api/vehicles/import", auth(func(w http.ResponseWriter, r *http.Request) {
		var rows []struct {
			VIN, Model, Option, Equipment, StatusSap, Status, Location string
			Mileage                                                    int
			ScheduleNumber                                             string
			Archive                                                    bool
			ColorName, Color, HistoryText, CommentsText                string
		}
		if body(r, &rows) != nil {
			fail(w, 400, "Некорректные данные")
			return
		}
		db.mu.Lock()
		defer db.mu.Unlock()
		created, updated := 0, 0
		for _, rr := range rows {
			vin := strings.ToUpper(strings.TrimSpace(rr.VIN))
			if vin == "" || strings.TrimSpace(rr.Model) == "" {
				continue
			}
			var v *Vehicle
			for i := range db.Vehicles {
				if db.Vehicles[i].VIN == vin {
					v = &db.Vehicles[i]
				}
			}
			isNew := v == nil
			if isNew {
				db.Vehicles = append(db.Vehicles, Vehicle{ID: "vin-" + vin, VIN: vin, Photos: []string{}, Entries: []Entry{}})
				v = &db.Vehicles[len(db.Vehicles)-1]
			}
			var ch []string
			if !isNew && v.Mileage != rr.Mileage {
				ch = append(ch, fmt.Sprintf("пробег %d → %d", v.Mileage, rr.Mileage))
			}
			if !isNew && v.Status != rr.Status {
				ch = append(ch, "статус «"+v.Status+"» → «"+rr.Status+"»")
			}
			v.Model = rr.Model
			v.Option = rr.Option
			v.Equipment = rr.Equipment
			v.StatusSap = rr.StatusSap
			if rr.Status != "" {
				v.Status = rr.Status
			} else if v.Status == "" {
				v.Status = "НЗП"
			}
			v.Location = rr.Location
			v.Mileage = rr.Mileage
			v.ScheduleNumber = rr.ScheduleNumber
			v.Archive = rr.Archive
			if rr.ColorName != "" {
				v.ColorName = rr.ColorName
				v.Color = rr.Color
			}
			if v.Color == "" {
				v.Color = "#aec1ff"
			}
			if nz := resolveZone(v.Location); nz != "" && nz != v.ZoneID {
				if v.ZoneID != "" {
					moveEntry(v, zoneName(v.ZoneID), zoneName(nz), " (импорт Excel)")
				}
				v.ZoneID = nz
			}
			v.UpdatedAt = time.Now()
			addE := func(kind, source, text string) {
				if strings.TrimSpace(text) == "" {
					return
				}
				v.Entries = append(v.Entries, Entry{ID: v.ID + "-" + rnd(6), Kind: kind, Source: source, Text: text, Author: "Импорт Excel", CreatedAt: time.Now(), Attachments: []Att{}})
			}
			addE("comment", "excel", rr.CommentsText)
			addE("history", "excel", rr.HistoryText)
			if isNew {
				v.Entries = append(v.Entries, Entry{ID: v.ID + "-h0", Kind: "history", Source: "system", Text: "Автомобиль добавлен импортом Excel.", Author: "Система", CreatedAt: time.Now(), Attachments: []Att{}})
				created++
			} else {
				if len(ch) > 0 {
					v.Entries = append(v.Entries, Entry{ID: v.ID + "-h" + rnd(4), Kind: "history", Source: "system", Text: "Импорт Excel: " + strings.Join(ch, "; ") + ".", Author: "Система", CreatedAt: time.Now(), Attachments: []Att{}})
				}
				updated++
			}
		}
		db.log(uname(r), urole(r), "IMPORT", "catalog", fmt.Sprintf("Импорт Excel: добавлено %d, обновлено %d", created, updated))
		save()
		wj(w, 200, map[string]int{"created": created, "updated": updated})
	}))

	mux.HandleFunc("PATCH /api/vehicles/{id}", auth(func(w http.ResponseWriter, r *http.Request) {
		var in map[string]any
		body(r, &in)
		db.mu.Lock()
		defer db.mu.Unlock()
		v := findVehicle(r.PathValue("id"))
		if v == nil {
			fail(w, 404, "Автомобиль не найден")
			return
		}
		var ch []string
		setStr := func(key string, cur *string) {
			if val, ok := in[key].(string); ok && val != *cur {
				ch = append(ch, key)
				*cur = val
			}
		}
		setStr("model", &v.Model)
		setStr("option", &v.Option)
		setStr("equipment", &v.Equipment)
		setStr("statusSap", &v.StatusSap)
		setStr("location", &v.Location)
		setStr("scheduleNumber", &v.ScheduleNumber)
		setStr("color", &v.Color)
		setStr("colorName", &v.ColorName)
		if val, ok := in["status"].(string); ok && val != v.Status {
			ch = append(ch, "статус «"+v.Status+"» → «"+val+"»")
			v.Status = val
		}
		if val, ok := in["mileage"].(float64); ok && int(val) != v.Mileage {
			ch = append(ch, fmt.Sprintf("пробег %d → %d", v.Mileage, int(val)))
			v.Mileage = int(val)
		}
		if val, ok := in["archive"].(bool); ok && val != v.Archive {
			ch = append(ch, "архив")
			v.Archive = val
		}
		if val, ok := in["zoneId"].(string); ok && val != v.ZoneID {
			oldN, newN := zoneName(v.ZoneID), zoneName(val)
			v.ZoneID = val
			moveEntry(v, oldN, newN, "")
			db.log(uname(r), urole(r), "MOVE", v.VIN, oldN+" → "+newN)
			ch = append(ch, "перемещён: "+oldN+" → "+newN)
		}
		if val, ok := in["spot"].(string); ok && val != v.Spot {
			v.Spot = val
			ch = append(ch, "место: «"+val+"»")
		}
		if val, ok := in["photos"].([]any); ok {
			v.Photos = []string{}
			for _, p := range val {
				if s, ok := p.(string); ok {
					v.Photos = append(v.Photos, s)
				}
			}
		}
		v.UpdatedAt = time.Now()
		if len(ch) > 0 {
			v.Entries = append(v.Entries, Entry{ID: v.ID + "-h" + rnd(4), Kind: "history", Source: "system", Text: "Изменены данные: " + strings.Join(ch, "; ") + ".", Author: "Система", CreatedAt: time.Now(), Attachments: []Att{}})
			db.log(uname(r), urole(r), "VEHICLE_EDIT", v.VIN, strings.Join(ch, "; "))
		}
		save()
		wj(w, 200, vehicleDTO(*v))
	}))

	mux.HandleFunc("DELETE /api/vehicles/{id}", adminOnly(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		v := findVehicle(r.PathValue("id"))
		if v == nil {
			fail(w, 404, "Автомобиль не найден")
			return
		}
		for i := range db.Vehicles {
			if db.Vehicles[i].ID == v.ID {
				db.Vehicles = append(db.Vehicles[:i], db.Vehicles[i+1:]...)
				break
			}
		}
		db.log(uname(r), urole(r), "VEHICLE_DELETE", v.VIN, "Удалён автомобиль "+v.Model)
		save()
		wj(w, 200, map[string]bool{"ok": true})
	}))

	mux.HandleFunc("POST /api/vehicles/{id}/entries", auth(func(w http.ResponseWriter, r *http.Request) {
		var in struct {
			Kind, Source, Text, Author string
			Attachments                []Att
		}
		body(r, &in)
		db.mu.Lock()
		defer db.mu.Unlock()
		v := findVehicle(r.PathValue("id"))
		if v == nil {
			fail(w, 404, "Автомобиль не найден")
			return
		}
		if in.Kind == "" {
			in.Kind = "comment"
		}
		if in.Source == "" {
			in.Source = "manual"
		}
		if in.Author == "" {
			in.Author = uname(r)
		}
		if in.Attachments == nil {
			in.Attachments = []Att{}
		}
		e := Entry{ID: v.ID + "-" + rnd(8), Kind: in.Kind, Source: in.Source, Text: in.Text, Author: in.Author, CreatedAt: time.Now(), Attachments: in.Attachments}
		v.Entries = append(v.Entries, e)
		db.log(uname(r), urole(r), "ENTRY_ADD", v.VIN, "Добавлена запись: "+abbrev(e.Text))
		save()
		wj(w, 200, vehicleDTO(*v))
	}))

	mux.HandleFunc("DELETE /api/vehicles/{id}/entries/{eid}", auth(func(w http.ResponseWriter, r *http.Request) {
		db.mu.Lock()
		defer db.mu.Unlock()
		v := findVehicle(r.PathValue("id"))
		if v == nil {
			fail(w, 404, "Автомобиль не найден")
			return
		}
		for i := range v.Entries {
			if v.Entries[i].ID == r.PathValue("eid") {
				if v.Entries[i].Author != uname(r) && urole(r) != "ADMIN" {
					fail(w, 403, "Нет прав")
					return
				}
				txt := v.Entries[i].Text
				v.Entries = append(v.Entries[:i], v.Entries[i+1:]...)
				db.log(uname(r), urole(r), "ENTRY_DELETE", v.VIN, abbrev(txt))
				save()
				wj(w, 200, vehicleDTO(*v))
				return
			}
		}
		fail(w, 404, "Запись не найдена")
	}))

	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type,Authorization")
		if r.Method == http.MethodOptions {
			w.WriteHeader(204)
			return
		}
		mux.ServeHTTP(w, r)
	})
	log.Println("Fleet Go server listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", handler))
}
